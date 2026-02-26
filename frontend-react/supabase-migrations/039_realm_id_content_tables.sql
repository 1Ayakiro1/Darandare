-- 039: Add realm_id to content tables (articles, posts, discussions, channels); backfill IT
-- Three realms: docs/plans/2026-02-26-three-realms-it-science-life-design.md

-- Helper: IT realm id for backfill
DO $$
DECLARE
  v_it_realm_id uuid;
BEGIN
  SELECT id INTO v_it_realm_id FROM public.realms WHERE slug = 'it' LIMIT 1;
  IF v_it_realm_id IS NULL THEN
    RAISE EXCEPTION 'Realm "it" not found. Run 037_realms_table.sql first.';
  END IF;

  -- 1. articles
  ALTER TABLE public.articles
    ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;
  UPDATE public.articles SET realm_id = v_it_realm_id WHERE realm_id IS NULL;
  ALTER TABLE public.articles ALTER COLUMN realm_id SET NOT NULL;
  CREATE INDEX IF NOT EXISTS idx_articles_realm ON public.articles(realm_id);
  COMMENT ON COLUMN public.articles.realm_id IS 'Realm this article belongs to (IT, Science, Life)';

  -- 2. posts
  ALTER TABLE public.posts
    ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;
  UPDATE public.posts SET realm_id = v_it_realm_id WHERE realm_id IS NULL;
  ALTER TABLE public.posts ALTER COLUMN realm_id SET NOT NULL;
  CREATE INDEX IF NOT EXISTS idx_posts_realm ON public.posts(realm_id);
  COMMENT ON COLUMN public.posts.realm_id IS 'Realm this post belongs to (IT, Science, Life)';

  -- 3. discussions
  ALTER TABLE public.discussions
    ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;
  UPDATE public.discussions SET realm_id = v_it_realm_id WHERE realm_id IS NULL;
  ALTER TABLE public.discussions ALTER COLUMN realm_id SET NOT NULL;
  CREATE INDEX IF NOT EXISTS idx_discussions_realm ON public.discussions(realm_id);
  COMMENT ON COLUMN public.discussions.realm_id IS 'Realm this discussion belongs to (IT, Science, Life)';

  -- 4. channels
  ALTER TABLE public.channels
    ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;
  UPDATE public.channels SET realm_id = v_it_realm_id WHERE realm_id IS NULL;
  ALTER TABLE public.channels ALTER COLUMN realm_id SET NOT NULL;
  CREATE INDEX IF NOT EXISTS idx_channels_realm ON public.channels(realm_id);
  COMMENT ON COLUMN public.channels.realm_id IS 'Realm this channel belongs to (IT, Science, Life)';
END $$;
