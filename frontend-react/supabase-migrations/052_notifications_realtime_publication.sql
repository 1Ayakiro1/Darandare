-- 052: Add notifications to supabase_realtime publication so postgres_changes (INSERT/UPDATE) are broadcast.
-- Frontend useNotificationRealtime subscribes to this; without the table in the publication, no events are received.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;
