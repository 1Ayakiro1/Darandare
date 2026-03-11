-- 078: Realm-aware display profile helper (get_display_profile)
-- Unified way to resolve display name, tag and avatar per (user, realm).
-- Uses realm_profiles when p_realm_id is provided and a row exists; otherwise falls back to profiles.
-- Safe to call from RPCs (SECURITY DEFINER, read-only).

CREATE OR REPLACE FUNCTION public.get_display_profile(
  p_user_id uuid,
  p_realm_id uuid DEFAULT NULL
)
RETURNS TABLE (
  user_id uuid,
  realm_id uuid,
  display_name text,
  tag text,
  avatar_url text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id AS user_id,
    COALESCE(rp.realm_id, p_realm_id) AS realm_id,
    COALESCE(rp.nickname, rp.username, p.nickname, p.username) AS display_name,
    COALESCE(rp.tag, p.tag) AS tag,
    COALESCE(rp.avatar, p.avatar, p.avatar_url) AS avatar_url
  FROM public.profiles p
  LEFT JOIN public.realm_profiles rp
    ON rp.user_id = p.id
   AND (p_realm_id IS NOT NULL AND rp.realm_id = p_realm_id)
  WHERE p.id = p_user_id;
END;
$$;

COMMENT ON FUNCTION public.get_display_profile(uuid, uuid) IS
  'Resolve display name, tag and avatar for a user in a given realm (or globally when realm is NULL), using realm_profiles when present and falling back to profiles.';

