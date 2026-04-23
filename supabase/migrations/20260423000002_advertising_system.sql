-- ============================================================
-- Advertising system: tables, RLS, and RPC functions
-- ============================================================

-- 1. Advertiser profiles (extends existing users)
CREATE TABLE IF NOT EXISTS public.advertisers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  company_name text NOT NULL DEFAULT '',
  website_url text,
  balance numeric(12,2) NOT NULL DEFAULT 0,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Ad campaigns
CREATE TABLE IF NOT EXISTS public.ad_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  advertiser_id uuid NOT NULL REFERENCES public.advertisers(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('notification', 'feed_article', 'feed_discussion', 'profile_banner', 'home_banner')),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  link_url text,
  image_url text,
  -- Pricing
  pricing_model text NOT NULL CHECK (pricing_model IN ('fixed', 'daily')) DEFAULT 'fixed',
  price numeric(12,2) NOT NULL DEFAULT 0,
  -- Targeting
  target_realm_id uuid REFERENCES public.realms(id),
  target_hubs text[] DEFAULT '{}',
  -- Status & moderation
  status text NOT NULL CHECK (status IN ('draft', 'pending', 'approved', 'active', 'paused', 'completed', 'rejected')) DEFAULT 'draft',
  rejection_reason text,
  -- Stats (denormalized for performance)
  impressions bigint NOT NULL DEFAULT 0,
  clicks bigint NOT NULL DEFAULT 0,
  -- Scheduling
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Ad impressions log (for analytics)
CREATE TABLE IF NOT EXISTS public.ad_impressions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  viewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  context text NOT NULL CHECK (context IN ('notification', 'feed', 'profile', 'home')),
  clicked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for analytics queries
CREATE INDEX idx_ad_impressions_campaign ON public.ad_impressions(campaign_id, created_at);
CREATE INDEX idx_ad_impressions_campaign_clicked ON public.ad_impressions(campaign_id, clicked) WHERE clicked = true;
CREATE INDEX idx_ad_campaigns_status ON public.ad_campaigns(status, type);
CREATE INDEX idx_ad_campaigns_advertiser ON public.ad_campaigns(advertiser_id);

-- Add ads_enabled to notification_preferences
ALTER TABLE public.notification_preferences
  ADD COLUMN IF NOT EXISTS ads_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ads_feed_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ads_notifications_enabled boolean NOT NULL DEFAULT true;

-- ============================================================
-- RLS policies
-- ============================================================

ALTER TABLE public.advertisers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_impressions ENABLE ROW LEVEL SECURITY;

-- Advertisers: users can read/write own profile
CREATE POLICY advertisers_own ON public.advertisers
  FOR ALL USING (user_id = auth.uid());

-- Ad campaigns: advertisers can manage own campaigns
CREATE POLICY ad_campaigns_own ON public.ad_campaigns
  FOR ALL USING (advertiser_id IN (SELECT id FROM public.advertisers WHERE user_id = auth.uid()));

-- Anyone can read active/approved campaigns (for display)
CREATE POLICY ad_campaigns_read_active ON public.ad_campaigns
  FOR SELECT USING (status IN ('approved', 'active'));

-- Ad impressions: system inserts, advertisers read own
CREATE POLICY ad_impressions_insert ON public.ad_impressions
  FOR INSERT WITH CHECK (true);

CREATE POLICY ad_impressions_read_own ON public.ad_impressions
  FOR SELECT USING (
    campaign_id IN (SELECT id FROM public.ad_campaigns WHERE advertiser_id IN (SELECT id FROM public.advertisers WHERE user_id = auth.uid()))
  );

-- ============================================================
-- RPC: Advertiser operations
-- ============================================================

-- Register as advertiser
CREATE OR REPLACE FUNCTION public.register_advertiser(p_company_name text, p_website_url text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid;
BEGIN
  INSERT INTO advertisers (user_id, company_name, website_url)
  VALUES (auth.uid(), p_company_name, p_website_url)
  ON CONFLICT (user_id) DO UPDATE SET company_name = p_company_name, website_url = p_website_url, updated_at = now()
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;

-- Create ad campaign
CREATE OR REPLACE FUNCTION public.create_ad_campaign(
  p_type text,
  p_title text,
  p_content text,
  p_link_url text DEFAULT NULL,
  p_image_url text DEFAULT NULL,
  p_pricing_model text DEFAULT 'fixed',
  p_price numeric DEFAULT 0,
  p_target_realm_id uuid DEFAULT NULL,
  p_target_hubs text[] DEFAULT '{}',
  p_starts_at timestamptz DEFAULT NULL,
  p_ends_at timestamptz DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_advertiser_id uuid;
  v_campaign_id uuid;
BEGIN
  SELECT id INTO v_advertiser_id FROM advertisers WHERE user_id = auth.uid();
  IF v_advertiser_id IS NULL THEN
    RAISE EXCEPTION 'Not registered as advertiser';
  END IF;

  INSERT INTO ad_campaigns (advertiser_id, type, title, content, link_url, image_url, pricing_model, price, target_realm_id, target_hubs, starts_at, ends_at, status)
  VALUES (v_advertiser_id, p_type, p_title, p_content, p_link_url, p_image_url, p_pricing_model, p_price, p_target_realm_id, p_target_hubs, p_starts_at, p_ends_at, 'pending')
  RETURNING id INTO v_campaign_id;
  RETURN v_campaign_id;
END;
$function$;

-- Get my campaigns
CREATE OR REPLACE FUNCTION public.get_my_ad_campaigns()
RETURNS TABLE(
  id uuid, type text, title text, content text, link_url text, image_url text,
  pricing_model text, price numeric, target_realm_id uuid, target_hubs text[],
  status text, rejection_reason text,
  impressions bigint, clicks bigint,
  starts_at timestamptz, ends_at timestamptz,
  created_at timestamptz, updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT c.id, c.type, c.title, c.content, c.link_url, c.image_url,
    c.pricing_model, c.price, c.target_realm_id, c.target_hubs,
    c.status, c.rejection_reason,
    c.impressions, c.clicks,
    c.starts_at, c.ends_at,
    c.created_at, c.updated_at
  FROM ad_campaigns c
  WHERE c.advertiser_id IN (SELECT id FROM advertisers WHERE user_id = auth.uid())
  ORDER BY c.created_at DESC;
END;
$function$;

-- Get campaign statistics (detailed)
CREATE OR REPLACE FUNCTION public.get_ad_campaign_stats(p_campaign_id uuid)
RETURNS TABLE(
  campaign_id uuid, campaign_title text, campaign_status text, campaign_type text,
  total_impressions bigint, total_clicks bigint,
  ctr numeric,
  impressions_today bigint, clicks_today bigint,
  impressions_last_7d bigint, clicks_last_7d bigint,
  daily_stats jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_total_impressions bigint;
  v_total_clicks bigint;
  v_impressions_today bigint;
  v_clicks_today bigint;
  v_impressions_7d bigint;
  v_clicks_7d bigint;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM ad_campaigns c
    JOIN advertisers a ON c.advertiser_id = a.id
    WHERE c.id = p_campaign_id AND a.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT c.impressions, c.clicks INTO v_total_impressions, v_total_clicks
  FROM ad_campaigns c WHERE c.id = p_campaign_id;

  SELECT count(*), count(*) FILTER (WHERE clicked)
  INTO v_impressions_today, v_clicks_today
  FROM ad_impressions WHERE campaign_id = p_campaign_id AND created_at >= current_date;

  SELECT count(*), count(*) FILTER (WHERE clicked)
  INTO v_impressions_7d, v_clicks_7d
  FROM ad_impressions WHERE campaign_id = p_campaign_id AND created_at >= current_date - 7;

  RETURN QUERY
  SELECT
    p_campaign_id,
    c.title, c.status, c.type,
    v_total_impressions,
    v_total_clicks,
    CASE WHEN v_total_impressions > 0 THEN round(v_total_clicks::numeric / v_total_impressions * 100, 2) ELSE 0 END,
    v_impressions_today,
    v_clicks_today,
    v_impressions_7d,
    v_clicks_7d,
    (
      SELECT jsonb_agg(jsonb_build_object('date', d::date, 'impressions', coalesce(imp.c, 0), 'clicks', coalesce(clk.c, 0)))
      FROM generate_series(current_date - 29, current_date, '1 day'::interval) d
      LEFT JOIN (SELECT date(created_at) as dd, count(*) as c FROM ad_impressions WHERE campaign_id = p_campaign_id AND created_at >= current_date - 30 GROUP BY 1) imp ON imp.dd = d::date
      LEFT JOIN (SELECT date(created_at) as dd, count(*) as c FROM ad_impressions WHERE campaign_id = p_campaign_id AND clicked AND created_at >= current_date - 30 GROUP BY 1) clk ON clk.dd = d::date
    )
  FROM ad_campaigns c WHERE c.id = p_campaign_id;
END;
$function$;

-- Record ad impression
CREATE OR REPLACE FUNCTION public.record_ad_impression(
  p_campaign_id uuid,
  p_context text,
  p_clicked boolean DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO ad_impressions (campaign_id, viewer_id, context, clicked)
  VALUES (p_campaign_id, auth.uid(), p_context, p_clicked);

  UPDATE ad_campaigns SET
    impressions = impressions + 1,
    clicks = clicks + CASE WHEN p_clicked THEN 1 ELSE 0 END,
    updated_at = now()
  WHERE id = p_campaign_id;
END;
$function$;

-- Get feed ads (for article/discussion feed)
CREATE OR REPLACE FUNCTION public.get_feed_ads(
  p_type text DEFAULT 'feed_article',
  p_realm_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 3
)
RETURNS TABLE(
  id uuid, title text, content text, link_url text, image_url text,
  advertiser_name text, is_ad boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF EXISTS (
    SELECT 1 FROM notification_preferences
    WHERE user_id = auth.uid() AND ads_feed_enabled = false
  ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT c.id, c.title, c.content, c.link_url, c.image_url,
    a.company_name, true
  FROM ad_campaigns c
  JOIN advertisers a ON c.advertiser_id = a.id
  WHERE c.status = 'active'
    AND c.type = p_type
    AND (p_realm_id IS NULL OR c.target_realm_id = p_realm_id OR c.target_realm_id IS NULL)
    AND (c.starts_at IS NULL OR c.starts_at <= now())
    AND (c.ends_at IS NULL OR c.ends_at >= now())
  ORDER BY random()
  LIMIT p_limit;
END;
$function$;

-- Pause/resume campaign
CREATE OR REPLACE FUNCTION public.toggle_ad_campaign(p_campaign_id uuid, p_action text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF p_action NOT IN ('pause', 'resume') THEN
    RAISE EXCEPTION 'Invalid action. Use pause or resume.';
  END IF;

  UPDATE ad_campaigns SET
    status = CASE WHEN p_action = 'pause' THEN 'paused' ELSE 'active' END,
    updated_at = now()
  WHERE id = p_campaign_id
    AND advertiser_id IN (SELECT id FROM advertisers WHERE user_id = auth.uid())
    AND (p_action = 'pause' AND status = 'active' OR p_action = 'resume' AND status = 'paused');
END;
$function$;
