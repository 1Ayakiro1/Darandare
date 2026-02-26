-- 042: Notifications realm_id (nullable) — backfill IT where applicable; NULL for system notifications

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS realm_id uuid REFERENCES public.realms(id) ON DELETE SET NULL;

UPDATE public.notifications
SET realm_id = (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1)
WHERE realm_id IS NULL
  AND (article_id IS NOT NULL OR post_id IS NOT NULL OR comment_id IS NOT NULL);
-- Leave NULL for notifications that are not clearly tied to realm content (system/global)

CREATE INDEX IF NOT EXISTS idx_notifications_realm ON public.notifications(realm_id);
COMMENT ON COLUMN public.notifications.realm_id IS 'Realm of the related content (IT, Science, Life); NULL for system/global notifications';
