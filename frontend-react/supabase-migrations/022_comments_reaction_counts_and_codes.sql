-- ============================================================
-- 022: Comments code-based reactions (reaction_counts + text reaction)
-- comments.reaction_counts jsonb; comment_reactions.reaction as text; sync trigger; RPC returns counts + user_reaction
-- ============================================================

-- Add reaction_counts to comments (per-code counts for UI)
ALTER TABLE public.comments
  ADD COLUMN IF NOT EXISTS reaction_counts jsonb NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.comments.reaction_counts IS 'Counts per reaction code e.g. {"heart":3,"like":1}; updated by trigger';

-- Allow any reaction code in comment_reactions (ensure text type)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'comment_reactions' AND column_name = 'reaction'
  ) THEN
    ALTER TABLE public.comment_reactions ALTER COLUMN reaction TYPE text;
  END IF;
EXCEPTION
  WHEN others THEN
    NULL;
END;
$$;

-- Function: recompute comment reaction aggregates (reaction_counts)
CREATE OR REPLACE FUNCTION public.sync_comment_reaction_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comment_id uuid;
  v_counts jsonb;
  v_likes int;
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
    FROM public.comment_reactions
    WHERE comment_id = v_comment_id
    GROUP BY reaction
  ) t;

  IF v_counts IS NULL THEN
    v_counts := '{}';
  END IF;

  v_likes := coalesce((v_counts->>'like')::int, 0) + coalesce((v_counts->>'fire')::int, 0)
    + coalesce((v_counts->>'heart')::int, 0) + coalesce((v_counts->>'think')::int, 0)
    + coalesce((v_counts->>'celebrate')::int, 0);
  v_dislikes := coalesce((v_counts->>'dislike')::int, 0);

  UPDATE public.comments
  SET reaction_counts = v_counts,
      likes_count = v_likes,
      dislikes_count = v_dislikes
  WHERE id = v_comment_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_comment_reaction_counts ON public.comment_reactions;
CREATE TRIGGER trigger_sync_comment_reaction_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.comment_reactions
  FOR EACH ROW
  EXECUTE PROCEDURE public.sync_comment_reaction_counts();

-- Backfill existing comments
WITH agg AS (
  SELECT comment_id,
    jsonb_object_agg(reaction, cnt) AS counts,
    coalesce(sum(cnt) FILTER (WHERE reaction IN ('like','fire','heart','think','celebrate')), 0) AS pos,
    coalesce(sum(cnt) FILTER (WHERE reaction = 'dislike'), 0) AS neg
  FROM (
    SELECT comment_id, reaction, count(*)::int AS cnt
    FROM public.comment_reactions
    GROUP BY comment_id, reaction
  ) t
  GROUP BY comment_id
)
UPDATE public.comments c
SET reaction_counts = COALESCE(agg.counts, '{}'),
    likes_count = agg.pos,
    dislikes_count = agg.neg
FROM agg
WHERE c.id = agg.comment_id;

-- RPC: toggle comment reaction by code; returns updated reaction_counts and user_reaction
CREATE OR REPLACE FUNCTION public.toggle_comment_reaction(
  p_comment_id uuid,
  p_user_id uuid,
  p_reaction text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing text;
  v_counts jsonb;
  v_user_reaction text;
BEGIN
  SELECT reaction INTO v_existing
  FROM public.comment_reactions
  WHERE comment_id = p_comment_id AND user_id = p_user_id
  LIMIT 1;

  IF v_existing = p_reaction THEN
    DELETE FROM public.comment_reactions
    WHERE comment_id = p_comment_id AND user_id = p_user_id;
    v_user_reaction := NULL;
  ELSIF v_existing IS NOT NULL THEN
    UPDATE public.comment_reactions
    SET reaction = p_reaction
    WHERE comment_id = p_comment_id AND user_id = p_user_id;
    v_user_reaction := p_reaction;
  ELSE
    INSERT INTO public.comment_reactions (comment_id, user_id, reaction)
    VALUES (p_comment_id, p_user_id, p_reaction);
    v_user_reaction := p_reaction;
  END IF;

  SELECT reaction_counts INTO v_counts
  FROM public.comments
  WHERE id = p_comment_id;

  RETURN jsonb_build_object(
    'reaction_counts', COALESCE(v_counts, '{}'),
    'user_reaction', v_user_reaction,
    'likes_count', (SELECT likes_count FROM public.comments WHERE id = p_comment_id),
    'dislikes_count', (SELECT dislikes_count FROM public.comments WHERE id = p_comment_id)
  );
END;
$$;
