-- ============================================================
-- 019: Reaction types (global emoji) and reaction_counts on articles
-- Table: reaction_types (seed: like, dislike, fire, heart, think, celebrate)
-- articles.reaction_counts jsonb; trigger to keep it in sync
-- Backward compat: keep likes_count/dislikes_count (positive=like,fire,heart,think,celebrate; negative=dislike)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.reaction_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  emoji text NOT NULL,
  label text NOT NULL,
  scope text NOT NULL DEFAULT 'global' CHECK (scope IN ('global', 'hub', 'premium')),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reaction_types_scope ON public.reaction_types(scope);
CREATE INDEX IF NOT EXISTS idx_reaction_types_sort ON public.reaction_types(scope, sort_order);
COMMENT ON TABLE public.reaction_types IS 'Reaction type catalog; Phase 2: hub_id nullable; Phase 3: cost, currency';

ALTER TABLE public.reaction_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read reaction_types" ON public.reaction_types FOR SELECT USING (true);

-- Seed global reactions (Phase 1)
INSERT INTO public.reaction_types (code, emoji, label, scope, sort_order) VALUES
  ('like', '👍', 'Like', 'global', 10),
  ('dislike', '👎', 'Dislike', 'global', 20),
  ('fire', '🔥', 'Fire', 'global', 30),
  ('heart', '❤️', 'Heart', 'global', 40),
  ('think', '🤔', 'Think', 'global', 50),
  ('celebrate', '🎉', 'Celebrate', 'global', 60)
ON CONFLICT (code) DO UPDATE SET emoji = EXCLUDED.emoji, label = EXCLUDED.label, sort_order = EXCLUDED.sort_order;

-- Add reaction_counts to articles (per-code counts for UI)
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS reaction_counts jsonb NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.articles.reaction_counts IS 'Counts per reaction code e.g. {"like":5,"fire":2}; updated by trigger';

-- Function: recompute article reaction aggregates (reaction_counts + likes_count/dislikes_count)
CREATE OR REPLACE FUNCTION public.sync_article_reaction_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_article_id uuid;
  v_counts jsonb;
  v_likes int;
  v_dislikes int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_article_id := OLD.article_id;
  ELSE
    v_article_id := NEW.article_id;
  END IF;

  SELECT jsonb_object_agg(reaction, cnt)
  INTO v_counts
  FROM (
    SELECT reaction, count(*)::int AS cnt
    FROM public.article_reactions
    WHERE article_id = v_article_id
    GROUP BY reaction
  ) t;

  IF v_counts IS NULL THEN
    v_counts := '{}';
  END IF;

  v_likes := coalesce((v_counts->>'like')::int, 0) + coalesce((v_counts->>'fire')::int, 0)
    + coalesce((v_counts->>'heart')::int, 0) + coalesce((v_counts->>'think')::int, 0)
    + coalesce((v_counts->>'celebrate')::int, 0);
  v_dislikes := coalesce((v_counts->>'dislike')::int, 0);

  UPDATE public.articles
  SET reaction_counts = v_counts,
      likes_count = v_likes,
      dislikes_count = v_dislikes
  WHERE id = v_article_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_article_reaction_counts ON public.article_reactions;
CREATE TRIGGER trigger_sync_article_reaction_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.article_reactions
  FOR EACH ROW
  EXECUTE PROCEDURE public.sync_article_reaction_counts();

-- Backfill existing articles (one-time): reaction_counts + likes_count/dislikes_count
WITH agg AS (
  SELECT article_id,
    jsonb_object_agg(reaction, cnt) AS counts,
    coalesce(sum(cnt) FILTER (WHERE reaction IN ('like','fire','heart','think','celebrate')), 0) AS pos,
    coalesce(sum(cnt) FILTER (WHERE reaction = 'dislike'), 0) AS neg
  FROM (
    SELECT article_id, reaction, count(*)::int AS cnt
    FROM public.article_reactions
    GROUP BY article_id, reaction
  ) t
  GROUP BY article_id
)
UPDATE public.articles a
SET reaction_counts = COALESCE(agg.counts, '{}'),
    likes_count = agg.pos,
    dislikes_count = agg.neg
FROM agg
WHERE a.id = agg.article_id;

-- Note: post_reactions, comment_reactions, discussion_reply_reactions keep 'like'/'dislike' for now.
-- We allow any reaction code in article_reactions (no check constraint); app validates against reaction_types.
