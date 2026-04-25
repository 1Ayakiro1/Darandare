ALTER TABLE public.ad_campaigns ADD COLUMN IF NOT EXISTS banner_size text DEFAULT 'medium';

-- Update get_notification_ads to include banner_size
CREATE OR REPLACE FUNCTION public.get_notification_ads(
  p_limit INTEGER DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content TEXT,
  link_url TEXT,
  image_url TEXT,
  advertiser_name TEXT,
  banner_size TEXT,
  is_ad BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT c.id, c.title, c.content, c.link_url, c.image_url,
    a.company_name, c.banner_size, true
  FROM ad_campaigns c
  JOIN advertisers a ON c.advertiser_id = a.id
  WHERE c.status IN ('approved', 'active')
    AND c.type = 'notification'
    AND (c.starts_at IS NULL OR c.starts_at <= now())
    AND (c.ends_at IS NULL OR c.ends_at >= now())
  ORDER BY c.created_at DESC
  LIMIT p_limit;
END;
$$;
