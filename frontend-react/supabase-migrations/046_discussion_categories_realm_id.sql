-- 046: Add realm_id to discussion_categories; backfill IT; unique per (realm_id, slug)
-- Enables per-realm forum category trees for Science and Life.

ALTER TABLE public.discussion_categories
  ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;

UPDATE public.discussion_categories
SET realm_id = (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1)
WHERE realm_id IS NULL;

ALTER TABLE public.discussion_categories
  ALTER COLUMN realm_id SET NOT NULL;

-- Drop old unique on slug, add unique on (realm_id, slug)
ALTER TABLE public.discussion_categories
  DROP CONSTRAINT IF EXISTS discussion_categories_slug_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_discussion_categories_realm_slug
  ON public.discussion_categories(realm_id, slug);

CREATE INDEX IF NOT EXISTS idx_discussion_categories_realm
  ON public.discussion_categories(realm_id);

CREATE INDEX IF NOT EXISTS idx_discussion_categories_realm_sort
  ON public.discussion_categories(realm_id, sort_order);

COMMENT ON COLUMN public.discussion_categories.realm_id IS 'Realm this category belongs to (IT, Science, Life)';
