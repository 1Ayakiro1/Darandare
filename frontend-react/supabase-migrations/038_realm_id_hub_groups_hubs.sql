-- 038: Add realm_id to hub_groups and hubs; backfill existing data to IT realm
-- Three realms: docs/plans/2026-02-26-three-realms-it-science-life-design.md

-- 1. hub_groups: add realm_id
ALTER TABLE public.hub_groups
  ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;

UPDATE public.hub_groups
SET realm_id = (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1)
WHERE realm_id IS NULL;

ALTER TABLE public.hub_groups
  ALTER COLUMN realm_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_hub_groups_realm ON public.hub_groups(realm_id);
COMMENT ON COLUMN public.hub_groups.realm_id IS 'Realm this group belongs to (IT, Science, Life)';

-- 2. hubs: add realm_id; unique per (realm_id, group_id, slug)
ALTER TABLE public.hubs
  ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;

UPDATE public.hubs
SET realm_id = (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1)
WHERE realm_id IS NULL;

ALTER TABLE public.hubs
  ALTER COLUMN realm_id SET NOT NULL;

-- Drop old unique (group_id, slug), add (realm_id, group_id, slug)
ALTER TABLE public.hubs
  DROP CONSTRAINT IF EXISTS hubs_group_id_slug_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_hubs_realm_group_slug
  ON public.hubs(realm_id, group_id, slug);

CREATE INDEX IF NOT EXISTS idx_hubs_realm ON public.hubs(realm_id);
COMMENT ON COLUMN public.hubs.realm_id IS 'Realm this hub belongs to (IT, Science, Life)';
