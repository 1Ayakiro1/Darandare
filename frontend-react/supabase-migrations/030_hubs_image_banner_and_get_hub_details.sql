-- 030: Hubs image/banner and get_hub_details RPC (vc.ru-style hub improvements)
-- Adds image_url, banner_url to hubs; RPC to fetch hub with subscribers_count.

ALTER TABLE public.hubs
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS banner_url text;

COMMENT ON COLUMN public.hubs.image_url IS 'Hub avatar/icon URL (e.g. R2 or Supabase Storage)';
COMMENT ON COLUMN public.hubs.banner_url IS 'Optional hub banner image URL';

-- RPC: get hub by slug or id with subscribers_count (exactly one of p_slug or p_id must be set)
CREATE OR REPLACE FUNCTION public.get_hub_details(p_slug text DEFAULT NULL, p_id uuid DEFAULT NULL)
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
    h.id,
    h.name,
    h.slug,
    h.description,
    h.image_url,
    h.banner_url,
    (SELECT COUNT(*)::bigint FROM public.user_hub_subscriptions u WHERE u.hub_id = h.id) AS subscribers_count
  FROM public.hubs h
  WHERE (p_slug IS NOT NULL AND h.slug = p_slug)
     OR (p_id IS NOT NULL AND h.id = p_id)
  LIMIT 1;
END;
$$;

COMMENT ON FUNCTION public.get_hub_details(text, uuid) IS 'Get hub by slug or id with subscribers_count; for hub page and popover';

-- RPC: return hub_id and subscribers_count for all hubs (for getHubGroupsWithHubs list)
CREATE OR REPLACE FUNCTION public.get_hub_subscriber_counts()
RETURNS TABLE (hub_id uuid, subscribers_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.hub_id, COUNT(*)::bigint
  FROM public.user_hub_subscriptions u
  GROUP BY u.hub_id;
$$;

COMMENT ON FUNCTION public.get_hub_subscriber_counts() IS 'Per-hub subscriber counts for list views';
