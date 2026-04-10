-- 080: Fix get_display_profile function: remove reference to non-existent rp.avatar column
-- The realm_profiles table doesn't have an avatar column, only profiles has avatar_url
-- This fixes the "column rp.avatar does not exist" error in search_discussions

DROP FUNCTION IF EXISTS public.get_display_profile(uuid, uuid);

CREATE OR REPLACE FUNCTION public.get_display_profile(
  p_user_id uuid,
  p_realm_id uuid DEFAULT NULL
)
RETURNS TABLE(
  user_id uuid,
  realm_id uuid,
  display_name text,
  tag text,
  avatar_url text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id AS user_id,
    COALESCE(rp.realm_id, p_realm_id) AS realm_id,
    COALESCE(rp.username, p.username) AS display_name,
    COALESCE(rp.tag, p.tag) AS tag,
    COALESCE(p.avatar_url, p.avatar_url) AS avatar_url
  FROM public.profiles p
  LEFT JOIN public.realm_profiles rp
    ON rp.user_id = p.id
   AND (p_realm_id IS NOT NULL AND rp.realm_id = p_realm_id)
  WHERE p.id = p_user_id;
END;
$$;

COMMENT ON FUNCTION public.get_display_profile IS 'Get user profile with realm-specific display name and avatar_url; fixes missing rp.avatar column issue.';
