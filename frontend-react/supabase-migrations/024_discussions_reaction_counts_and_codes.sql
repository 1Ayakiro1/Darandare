-- ============================================================
-- 024: Discussion topics (themes) code-based reactions
-- Table: discussion_reactions; discussions.reaction_counts jsonb; sync trigger; RPC toggle_discussion_reaction
-- ============================================================

-- discussion_reactions: one reaction per user per discussion (topic)
CREATE TABLE IF NOT EXISTS public.discussion_reactions (
  discussion_id uuid NOT NULL REFERENCES public.discussions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction text NOT NULL DEFAULT 'like',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (discussion_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_discussion_reactions_discussion ON public.discussion_reactions(discussion_id);
COMMENT ON TABLE public.discussion_reactions IS 'Reactions on discussion topics (like, fire, heart, etc.)';

-- RLS
ALTER TABLE public.discussion_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read discussion_reactions"
  ON public.discussion_reactions FOR SELECT USING (true);
CREATE POLICY "Authenticated can insert own discussion_reactions"
  ON public.discussion_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own discussion_reactions"
  ON public.discussion_reactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own discussion_reactions"
  ON public.discussion_reactions FOR DELETE USING (auth.uid() = user_id);

-- Add reaction_counts to discussions
ALTER TABLE public.discussions
  ADD COLUMN IF NOT EXISTS reaction_counts jsonb NOT NULL DEFAULT '{}';
COMMENT ON COLUMN public.discussions.reaction_counts IS 'Counts per reaction code; updated by trigger';

-- Sync trigger
CREATE OR REPLACE FUNCTION public.sync_discussion_reaction_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_discussion_id uuid;
  v_counts jsonb;
  v_likes int;
  v_dislikes int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_discussion_id := OLD.discussion_id;
  ELSE
    v_discussion_id := NEW.discussion_id;
  END IF;

  SELECT jsonb_object_agg(reaction, cnt)
  INTO v_counts
  FROM (
    SELECT reaction, count(*)::int AS cnt
    FROM public.discussion_reactions
    WHERE discussion_id = v_discussion_id
    GROUP BY reaction
  ) t;

  IF v_counts IS NULL THEN
    v_counts := '{}';
  END IF;

  v_likes := coalesce((v_counts->>'like')::int, 0) + coalesce((v_counts->>'fire')::int, 0)
    + coalesce((v_counts->>'heart')::int, 0) + coalesce((v_counts->>'think')::int, 0)
    + coalesce((v_counts->>'celebrate')::int, 0);
  v_dislikes := coalesce((v_counts->>'dislike')::int, 0);

  UPDATE public.discussions
  SET reaction_counts = v_counts,
      likes_count = v_likes,
      dislikes_count = v_dislikes
  WHERE id = v_discussion_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_discussion_reaction_counts ON public.discussion_reactions;
CREATE TRIGGER trigger_sync_discussion_reaction_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.discussion_reactions
  FOR EACH ROW
  EXECUTE PROCEDURE public.sync_discussion_reaction_counts();

-- RPC: toggle discussion (topic) reaction
CREATE OR REPLACE FUNCTION public.toggle_discussion_reaction(
  p_discussion_id uuid,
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
  FROM public.discussion_reactions
  WHERE discussion_id = p_discussion_id AND user_id = p_user_id
  LIMIT 1;

  IF v_existing = p_reaction THEN
    DELETE FROM public.discussion_reactions
    WHERE discussion_id = p_discussion_id AND user_id = p_user_id;
    v_user_reaction := NULL;
  ELSIF v_existing IS NOT NULL THEN
    UPDATE public.discussion_reactions
    SET reaction = p_reaction
    WHERE discussion_id = p_discussion_id AND user_id = p_user_id;
    v_user_reaction := p_reaction;
  ELSE
    INSERT INTO public.discussion_reactions (discussion_id, user_id, reaction)
    VALUES (p_discussion_id, p_user_id, p_reaction);
    v_user_reaction := p_reaction;
  END IF;

  SELECT reaction_counts INTO v_counts
  FROM public.discussions
  WHERE id = p_discussion_id;

  RETURN jsonb_build_object(
    'reaction_counts', COALESCE(v_counts, '{}'),
    'user_reaction', v_user_reaction,
    'likes_count', (SELECT likes_count FROM public.discussions WHERE id = p_discussion_id),
    'dislikes_count', (SELECT dislikes_count FROM public.discussions WHERE id = p_discussion_id)
  );
END;
$$;

COMMENT ON FUNCTION public.toggle_discussion_reaction(uuid, uuid, text) IS 'Toggle current user reaction on a discussion topic; returns updated counts';
