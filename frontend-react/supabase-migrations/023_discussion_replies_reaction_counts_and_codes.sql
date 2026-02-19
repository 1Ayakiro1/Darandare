-- ============================================================
-- 023: Discussion replies code-based reactions (reaction_counts + text reaction)
-- discussion_replies.reaction_counts jsonb; discussion_reply_reactions.reaction as text; sync trigger; RPC returns counts + user_reaction
-- ============================================================

-- Add reaction_counts to discussion_replies
ALTER TABLE public.discussion_replies
  ADD COLUMN IF NOT EXISTS reaction_counts jsonb NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.discussion_replies.reaction_counts IS 'Counts per reaction code e.g. {"heart":2,"like":1}; updated by trigger';

-- Allow any reaction code in discussion_reply_reactions (ensure text type)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'discussion_reply_reactions' AND column_name = 'reaction'
  ) THEN
    ALTER TABLE public.discussion_reply_reactions ALTER COLUMN reaction TYPE text;
  END IF;
EXCEPTION
  WHEN others THEN
    NULL;
END;
$$;

-- Function: recompute discussion_reply reaction aggregates (reaction_counts)
CREATE OR REPLACE FUNCTION public.sync_discussion_reply_reaction_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reply_id uuid;
  v_counts jsonb;
  v_likes int;
  v_dislikes int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_reply_id := OLD.reply_id;
  ELSE
    v_reply_id := NEW.reply_id;
  END IF;

  SELECT jsonb_object_agg(reaction, cnt)
  INTO v_counts
  FROM (
    SELECT reaction, count(*)::int AS cnt
    FROM public.discussion_reply_reactions
    WHERE reply_id = v_reply_id
    GROUP BY reaction
  ) t;

  IF v_counts IS NULL THEN
    v_counts := '{}';
  END IF;

  v_likes := coalesce((v_counts->>'like')::int, 0) + coalesce((v_counts->>'fire')::int, 0)
    + coalesce((v_counts->>'heart')::int, 0) + coalesce((v_counts->>'think')::int, 0)
    + coalesce((v_counts->>'celebrate')::int, 0);
  v_dislikes := coalesce((v_counts->>'dislike')::int, 0);

  UPDATE public.discussion_replies
  SET reaction_counts = v_counts,
      likes_count = v_likes,
      dislikes_count = v_dislikes
  WHERE id = v_reply_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_discussion_reply_reaction_counts ON public.discussion_reply_reactions;
CREATE TRIGGER trigger_sync_discussion_reply_reaction_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.discussion_reply_reactions
  FOR EACH ROW
  EXECUTE PROCEDURE public.sync_discussion_reply_reaction_counts();

-- Backfill existing discussion_replies
WITH agg AS (
  SELECT reply_id,
    jsonb_object_agg(reaction, cnt) AS counts,
    coalesce(sum(cnt) FILTER (WHERE reaction IN ('like','fire','heart','think','celebrate')), 0) AS pos,
    coalesce(sum(cnt) FILTER (WHERE reaction = 'dislike'), 0) AS neg
  FROM (
    SELECT reply_id, reaction, count(*)::int AS cnt
    FROM public.discussion_reply_reactions
    GROUP BY reply_id, reaction
  ) t
  GROUP BY reply_id
)
UPDATE public.discussion_replies d
SET reaction_counts = COALESCE(agg.counts, '{}'),
    likes_count = agg.pos,
    dislikes_count = agg.neg
FROM agg
WHERE d.id = agg.reply_id;

-- RPC: toggle discussion reply reaction by code; returns updated reaction_counts and user_reaction
CREATE OR REPLACE FUNCTION public.toggle_discussion_reply_reaction(
  p_reply_id uuid,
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
  FROM public.discussion_reply_reactions
  WHERE reply_id = p_reply_id AND user_id = p_user_id
  LIMIT 1;

  IF v_existing = p_reaction THEN
    DELETE FROM public.discussion_reply_reactions
    WHERE reply_id = p_reply_id AND user_id = p_user_id;
    v_user_reaction := NULL;
  ELSIF v_existing IS NOT NULL THEN
    UPDATE public.discussion_reply_reactions
    SET reaction = p_reaction
    WHERE reply_id = p_reply_id AND user_id = p_user_id;
    v_user_reaction := p_reaction;
  ELSE
    INSERT INTO public.discussion_reply_reactions (reply_id, user_id, reaction)
    VALUES (p_reply_id, p_user_id, p_reaction);
    v_user_reaction := p_reaction;
  END IF;

  SELECT reaction_counts INTO v_counts
  FROM public.discussion_replies
  WHERE id = p_reply_id;

  RETURN jsonb_build_object(
    'reaction_counts', COALESCE(v_counts, '{}'),
    'user_reaction', v_user_reaction,
    'likes_count', (SELECT likes_count FROM public.discussion_replies WHERE id = p_reply_id),
    'dislikes_count', (SELECT dislikes_count FROM public.discussion_replies WHERE id = p_reply_id)
  );
END;
$$;
