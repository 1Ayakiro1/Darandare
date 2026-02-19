-- ============================================================
-- 021: Posts code-based reactions (reaction_counts + text reaction)
-- posts.reaction_counts jsonb; post_reactions.reaction as text; sync trigger; RPC returns counts + user_reaction
-- ============================================================

-- Add reaction_counts to posts (per-code counts for UI)
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS reaction_counts jsonb NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.posts.reaction_counts IS 'Counts per reaction code e.g. {"like":5,"fire":2}; updated by trigger';

-- Allow any reaction code in post_reactions (drop like/dislike-only constraint if exists, then ensure text type)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'post_reactions' AND column_name = 'reaction'
  ) THEN
    ALTER TABLE public.post_reactions ALTER COLUMN reaction TYPE text;
  END IF;
EXCEPTION
  WHEN others THEN
    NULL; -- ignore if constraint/type change fails (e.g. already text)
END;
$$;

-- Function: recompute post reaction aggregates (reaction_counts + likes_count/dislikes_count)
CREATE OR REPLACE FUNCTION public.sync_post_reaction_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_id uuid;
  v_counts jsonb;
  v_likes int;
  v_dislikes int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_post_id := OLD.post_id;
  ELSE
    v_post_id := NEW.post_id;
  END IF;

  SELECT jsonb_object_agg(reaction, cnt)
  INTO v_counts
  FROM (
    SELECT reaction, count(*)::int AS cnt
    FROM public.post_reactions
    WHERE post_id = v_post_id
    GROUP BY reaction
  ) t;

  IF v_counts IS NULL THEN
    v_counts := '{}';
  END IF;

  v_likes := coalesce((v_counts->>'like')::int, 0) + coalesce((v_counts->>'fire')::int, 0)
    + coalesce((v_counts->>'heart')::int, 0) + coalesce((v_counts->>'think')::int, 0)
    + coalesce((v_counts->>'celebrate')::int, 0);
  v_dislikes := coalesce((v_counts->>'dislike')::int, 0);

  UPDATE public.posts
  SET reaction_counts = v_counts,
      likes_count = v_likes,
      dislikes_count = v_dislikes
  WHERE id = v_post_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_post_reaction_counts ON public.post_reactions;
CREATE TRIGGER trigger_sync_post_reaction_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.post_reactions
  FOR EACH ROW
  EXECUTE PROCEDURE public.sync_post_reaction_counts();

-- Backfill existing posts
WITH agg AS (
  SELECT post_id,
    jsonb_object_agg(reaction, cnt) AS counts,
    coalesce(sum(cnt) FILTER (WHERE reaction IN ('like','fire','heart','think','celebrate')), 0) AS pos,
    coalesce(sum(cnt) FILTER (WHERE reaction = 'dislike'), 0) AS neg
  FROM (
    SELECT post_id, reaction, count(*)::int AS cnt
    FROM public.post_reactions
    GROUP BY post_id, reaction
  ) t
  GROUP BY post_id
)
UPDATE public.posts p
SET reaction_counts = COALESCE(agg.counts, '{}'),
    likes_count = agg.pos,
    dislikes_count = agg.neg
FROM agg
WHERE p.id = agg.post_id;

-- RPC: toggle post reaction by code; returns updated reaction_counts and user_reaction
CREATE OR REPLACE FUNCTION public.toggle_post_reaction(
  p_post_id uuid,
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
  FROM public.post_reactions
  WHERE post_id = p_post_id AND user_id = p_user_id
  LIMIT 1;

  IF v_existing = p_reaction THEN
    DELETE FROM public.post_reactions
    WHERE post_id = p_post_id AND user_id = p_user_id;
    v_user_reaction := NULL;
  ELSIF v_existing IS NOT NULL THEN
    UPDATE public.post_reactions
    SET reaction = p_reaction
    WHERE post_id = p_post_id AND user_id = p_user_id;
    v_user_reaction := p_reaction;
  ELSE
    INSERT INTO public.post_reactions (post_id, user_id, reaction)
    VALUES (p_post_id, p_user_id, p_reaction);
    v_user_reaction := p_reaction;
  END IF;

  SELECT reaction_counts INTO v_counts
  FROM public.posts
  WHERE id = p_post_id;

  RETURN jsonb_build_object(
    'reaction_counts', COALESCE(v_counts, '{}'),
    'user_reaction', v_user_reaction,
    'likes_count', (SELECT likes_count FROM public.posts WHERE id = p_post_id),
    'dislikes_count', (SELECT dislikes_count FROM public.posts WHERE id = p_post_id)
  );
END;
$$;
