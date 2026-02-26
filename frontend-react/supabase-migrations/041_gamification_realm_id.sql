-- 041: Gamification per realm — add realm_id to user_gamification
-- PK becomes (user_id, realm_id); backfill existing rows to IT realm.

ALTER TABLE public.user_gamification
  ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE CASCADE;

UPDATE public.user_gamification
SET realm_id = (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1)
WHERE realm_id IS NULL;

ALTER TABLE public.user_gamification
  ALTER COLUMN realm_id SET NOT NULL;

ALTER TABLE public.user_gamification
  DROP CONSTRAINT IF EXISTS user_gamification_pkey;

ALTER TABLE public.user_gamification
  ADD PRIMARY KEY (user_id, realm_id);

CREATE INDEX IF NOT EXISTS idx_user_gamification_realm ON public.user_gamification(realm_id);
COMMENT ON COLUMN public.user_gamification.realm_id IS 'Realm this gamification data belongs to (IT, Science, Life)';
