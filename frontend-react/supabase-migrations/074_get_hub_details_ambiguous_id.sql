-- 074: Fix ambiguous "id" in get_hub_details: (SELECT id FROM public.realms ...) conflicts with RETURNS TABLE (id ...).
-- Qualify as r.id in the realm default subquery (same fix as 045 for search_articles/search_discussions).

DROP FUNCTION IF EXISTS public.get_hub_details(text, uuid, uuid);

CREATE OR REPLACE FUNCTION public.get_hub_details(
  p_slug text DEFAULT NULL,
  p_id uuid DEFAULT NULL,
  p_realm_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  description text,
  image_url text,
  banner_url text,
  subscribers_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (p_slug IS NULL) = (p_id IS NULL) THEN
    RAISE EXCEPTION 'Exactly one of p_slug or p_id must be provided';
  END IF;
  RETURN QUERY
  SELECT
    h.id, h.name, h.slug, h.description, h.image_url, h.banner_url,
    (SELECT COUNT(*)::bigint FROM public.user_hub_subscriptions u WHERE u.hub_id = h.id) AS subscribers_count
  FROM public.hubs h
  WHERE h.realm_id = COALESCE(p_realm_id, (SELECT r.id FROM public.realms r WHERE r.slug = 'it' LIMIT 1))
    AND ((p_slug IS NOT NULL AND h.slug = p_slug) OR (p_id IS NOT NULL AND h.id = p_id))
  LIMIT 1;
END;
$$;

COMMENT ON FUNCTION public.get_hub_details(text, uuid, uuid) IS 'Get hub by slug or id within realm; p_realm_id defaults to IT. Fix: qualify realms.id to avoid ambiguous id.';
