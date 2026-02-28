-- 064: Sync display name from realm_profiles to profiles so comments, notifications, posts, discussions show the updated name.
-- All those features join on public.profiles (id, username, nickname), not realm_profiles.
-- Trigger runs server-side with SECURITY DEFINER so sync works regardless of RLS on profiles.

CREATE OR REPLACE FUNCTION public.sync_realm_profile_display_name_to_profiles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET
    username = COALESCE(NEW.username, username),
    nickname = COALESCE(NEW.nickname, NEW.username, nickname)
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.sync_realm_profile_display_name_to_profiles() IS
  'Syncs username/nickname from realm_profiles to profiles so global display (comments, notifications, posts) stays in sync.';

DROP TRIGGER IF EXISTS tr_sync_realm_profile_display_name_to_profiles ON public.realm_profiles;
CREATE TRIGGER tr_sync_realm_profile_display_name_to_profiles
  AFTER INSERT OR UPDATE OF username, nickname
  ON public.realm_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_realm_profile_display_name_to_profiles();

-- Ensure authenticated users can update their own profile row (for client-side and legacy path).
-- If RLS is not enabled on profiles, this policy is inactive until RLS is enabled.
-- profiles.id is the user UUID (references auth.users).
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);
