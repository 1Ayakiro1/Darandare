-- 059: Notification preferences per user (in-app toggles: comments, reactions, add-to-collection).
-- Used by notification triggers to skip creating notifications when user has disabled a category.
-- RLS: user can only read/insert/update own row. No DELETE policy (optional; prefer soft consistency).

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  push_comments boolean NOT NULL DEFAULT true,
  push_reactions boolean NOT NULL DEFAULT true,
  push_add_to_collection boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.notification_preferences IS 'Per-user notification toggles. Missing row = all enabled (default).';
COMMENT ON COLUMN public.notification_preferences.push_comments IS 'Notify on new comments and replies to my articles.';
COMMENT ON COLUMN public.notification_preferences.push_reactions IS 'Notify on article_like and comment_like.';
COMMENT ON COLUMN public.notification_preferences.push_add_to_collection IS 'Notify when my article is added to someone else''s collection.';

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notification_preferences_select_own" ON public.notification_preferences;
CREATE POLICY "notification_preferences_select_own"
  ON public.notification_preferences FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notification_preferences_insert_own" ON public.notification_preferences;
CREATE POLICY "notification_preferences_insert_own"
  ON public.notification_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notification_preferences_update_own" ON public.notification_preferences;
CREATE POLICY "notification_preferences_update_own"
  ON public.notification_preferences FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Optional: updated_at on UPDATE (same pattern as user_gamification)
CREATE OR REPLACE FUNCTION public.notification_preferences_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER tr_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.notification_preferences_updated_at();
