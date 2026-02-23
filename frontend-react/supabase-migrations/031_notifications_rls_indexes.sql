-- RLS and indexes for notifications table (table is assumed to exist).
-- Ensures users can only read/update their own rows; INSERT left to backend/triggers.
-- Add table to supabase_realtime publication if not already for INSERT/UPDATE events.

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- SELECT: authenticated user can only see their own notifications
CREATE POLICY notifications_select_own
  ON public.notifications
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- UPDATE: authenticated user can only update their own (e.g. mark as read)
CREATE POLICY notifications_update_own
  ON public.notifications
  FOR UPDATE
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- DELETE: authenticated user can only delete their own
CREATE POLICY notifications_delete_own
  ON public.notifications
  FOR DELETE
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Indexes for list (by user, newest first) and unread count
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read
  ON public.notifications (user_id, is_read)
  WHERE is_read = false;
