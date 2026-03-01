-- ============================================================
-- 066: Full reaction support for post_comments
-- Adds reaction_counts jsonb to post_comments,
-- sync trigger from post_comment_reactions,
-- and toggle_post_comment_reaction RPC.
-- (table post_comment_reactions + RLS policies already exist)
-- ============================================================

-- 1. Add reaction_counts jsonb column to post_comments
ALTER TABLE public.post_comments
  ADD COLUMN IF NOT EXISTS reaction_counts jsonb NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.post_comments.reaction_counts IS
  'Per-code reaction counts e.g. {"heart":3,"fire":1}; updated by trigger';

-- 2. Sync function: recompute post_comment reaction aggregates
CREATE OR REPLACE FUNCTION public.sync_post_comment_reaction_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comment_id uuid;
  v_counts jsonb;
  v_likes  int;
  v_dislikes int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_comment_id := OLD.comment_id;
  ELSE
    v_comment_id := NEW.comment_id;
  END IF;

  SELECT jsonb_object_agg(reaction, cnt)
  INTO v_counts
  FROM (
    SELECT reaction, count(*)::int AS cnt
    FROM public.post_comment_reactions
    WHERE comment_id = v_comment_id
    GROUP BY reaction
  ) t;

  IF v_counts IS NULL THEN v_counts := '{}'; END IF;

  v_likes    := coalesce((v_counts->>'like')::int, 0)
              + coalesce((v_counts->>'fire')::int, 0)
              + coalesce((v_counts->>'heart')::int, 0)
              + coalesce((v_counts->>'think')::int, 0)
              + coalesce((v_counts->>'celebrate')::int, 0);
  v_dislikes := coalesce((v_counts->>'dislike')::int, 0);

  UPDATE public.post_comments
  SET
    reaction_counts = v_counts,
    likes_count     = v_likes,
    dislikes_count  = v_dislikes
  WHERE id = v_comment_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_post_comment_reaction_counts ON public.post_comment_reactions;
CREATE TRIGGER trigger_sync_post_comment_reaction_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.post_comment_reactions
  FOR EACH ROW
  EXECUTE PROCEDURE public.sync_post_comment_reaction_counts();

-- 3. Toggle RPC: same pattern as toggle_comment_reaction
CREATE OR REPLACE FUNCTION public.toggle_post_comment_reaction(
  p_comment_id uuid,
  p_user_id    uuid,
  p_reaction   text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing     text;
  v_counts       jsonb;
  v_user_reaction text;
BEGIN
  SELECT reaction INTO v_existing
  FROM public.post_comment_reactions
  WHERE comment_id = p_comment_id AND user_id = p_user_id
  LIMIT 1;

  IF v_existing = p_reaction THEN
    DELETE FROM public.post_comment_reactions
    WHERE comment_id = p_comment_id AND user_id = p_user_id;
    v_user_reaction := NULL;
  ELSIF v_existing IS NOT NULL THEN
    UPDATE public.post_comment_reactions
    SET reaction = p_reaction
    WHERE comment_id = p_comment_id AND user_id = p_user_id;
    v_user_reaction := p_reaction;
  ELSE
    INSERT INTO public.post_comment_reactions (comment_id, user_id, reaction)
    VALUES (p_comment_id, p_user_id, p_reaction);
    v_user_reaction := p_reaction;
  END IF;

  SELECT reaction_counts INTO v_counts
  FROM public.post_comments
  WHERE id = p_comment_id;

  RETURN jsonb_build_object(
    'reaction_counts', COALESCE(v_counts, '{}'),
    'user_reaction',   v_user_reaction,
    'likes_count',     (SELECT likes_count    FROM public.post_comments WHERE id = p_comment_id),
    'dislikes_count',  (SELECT dislikes_count FROM public.post_comments WHERE id = p_comment_id)
  );
END;
$$;

-- 4. Backfill reaction_counts for any existing post_comment_reactions rows
WITH agg AS (
  SELECT
    comment_id,
    jsonb_object_agg(reaction, cnt) AS counts,
    COALESCE(SUM(cnt) FILTER (WHERE reaction IN ('like','fire','heart','think','celebrate')), 0) AS pos,
    COALESCE(SUM(cnt) FILTER (WHERE reaction = 'dislike'), 0) AS neg
  FROM (
    SELECT comment_id, reaction, COUNT(*)::int AS cnt
    FROM public.post_comment_reactions
    GROUP BY comment_id, reaction
  ) t
  GROUP BY comment_id
)
UPDATE public.post_comments c
SET
  reaction_counts = COALESCE(agg.counts, '{}'),
  likes_count     = agg.pos,
  dislikes_count  = agg.neg
FROM agg
WHERE c.id = agg.comment_id;
