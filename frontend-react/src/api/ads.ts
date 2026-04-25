/**
 * Advertising API — Supabase RPC functions for ad campaigns
 */
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import type {
  AdCampaign,
  AdCampaignStats,
  Advertiser,
  CreateAdCampaignInput,
  FeedAd,
} from '@/types/ad'

// ─── Helpers ──────────────────────────────────────────────

async function getCurrentUserUuid() {
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error || !session?.user?.id) return null
  return session.user.id
}

function transformCampaign(raw: any): AdCampaign {
  return {
    id: String(raw.id),
    type: raw.type,
    title: raw.title,
    content: raw.content,
    linkUrl: raw.link_url ?? null,
    imageUrl: raw.image_url ?? null,
    bannerSize: raw.banner_size ?? null,
    pricingModel: raw.pricing_model,
    price: Number(raw.price),
    targetRealmId: raw.target_realm_id ? String(raw.target_realm_id) : null,
    targetHubs: raw.target_hubs ?? [],
    status: raw.status,
    rejectionReason: raw.rejection_reason ?? null,
    impressions: Number(raw.impressions) ?? 0,
    clicks: Number(raw.clicks) ?? 0,
    startsAt: raw.starts_at ?? null,
    endsAt: raw.ends_at ?? null,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  }
}

function transformStats(raw: any): AdCampaignStats {
  return {
    campaignId: String(raw.campaign_id),
    campaignTitle: raw.campaign_title,
    campaignStatus: raw.campaign_status,
    campaignType: raw.campaign_type,
    totalImpressions: Number(raw.total_impressions),
    totalClicks: Number(raw.total_clicks),
    ctr: Number(raw.ctr),
    impressionsToday: Number(raw.impressions_today),
    clicksToday: Number(raw.clicks_today),
    impressionsLast7d: Number(raw.impressions_last_7d),
    clicksLast7d: Number(raw.clicks_last_7d),
    dailyStats: (raw.daily_stats ?? []).map((d: any) => ({
      date: d.date,
      impressions: Number(d.impressions),
      clicks: Number(d.clicks),
    })),
  }
}

function transformFeedAd(raw: any): FeedAd {
  return {
    id: String(raw.id),
    title: raw.title,
    content: raw.content,
    linkUrl: raw.link_url ?? null,
    imageUrl: raw.image_url ?? null,
    advertiserName: raw.advertiser_name,
    bannerSize: raw.banner_size ?? null,
    isAd: true,
  }
}

// ─── Advertiser ───────────────────────────────────────────

export async function registerAdvertiser(companyName: string, websiteUrl?: string): Promise<string> {
  const { data, error } = await supabase.rpc('register_advertiser', {
    p_company_name: companyName,
    p_website_url: websiteUrl ?? null,
  })
  if (error) {
    logger.error('Error registering advertiser', error)
    throw error
  }
  return String(data)
}

export async function getAdvertiserProfile(): Promise<Advertiser | null> {
  const userUuid = await getCurrentUserUuid()
  if (!userUuid) return null

  const { data, error } = await supabase
    .from('advertisers')
    .select('*')
    .eq('user_id', userUuid)
    .maybeSingle()

  if (error) {
    logger.error('Error fetching advertiser profile', error)
    throw error
  }
  if (!data) return null

  return {
    id: String(data.id),
    userId: String(data.user_id),
    companyName: data.company_name,
    websiteUrl: data.website_url ?? null,
    balance: Number(data.balance),
    isVerified: data.is_verified,
    createdAt: data.created_at,
  }
}

// ─── Campaigns ────────────────────────────────────────────

export async function createAdCampaign(input: CreateAdCampaignInput): Promise<string> {
  const { data, error } = await supabase.rpc('create_ad_campaign', {
    p_type: input.type,
    p_title: input.title,
    p_content: input.content,
    p_link_url: input.linkUrl ?? null,
    p_image_url: input.imageUrl ?? null,
    p_banner_size: input.bannerSize ?? null,
    p_pricing_model: input.pricingModel,
    p_price: input.price,
    p_target_realm_id: input.targetRealmId ?? null,
    p_target_hubs: input.targetHubs ?? [],
    p_starts_at: input.startsAt ?? null,
    p_ends_at: input.endsAt ?? null,
  })
  if (error) {
    logger.error('Error creating ad campaign', error)
    throw error
  }
  return String(data)
}

export async function getMyAdCampaigns(): Promise<AdCampaign[]> {
  // Direct query instead of RPC — avoids PostgREST schema cache 400 errors
  const userId = await getCurrentUserUuid()
  if (!userId) return []

  // Get advertiser id for current user
  const { data: advRows, error: advError } = await supabase
    .from('advertisers')
    .select('id')
    .eq('user_id', userId)
    .limit(1)

  if (advError || !advRows?.length) {
    if (advError) logger.error('Error fetching advertiser', advError)
    return []
  }

  const advertiserId = advRows[0].id

  const { data, error } = await supabase
    .from('ad_campaigns')
    .select('id, type, title, content, link_url, image_url, banner_size, pricing_model, price, target_realm_id, target_hubs, status, rejection_reason, impressions, clicks, starts_at, ends_at, created_at, updated_at')
    .eq('advertiser_id', advertiserId)
    .order('created_at', { ascending: false })

  if (error) {
    logger.error('Error fetching my ad campaigns', error)
    throw error
  }
  return (data ?? []).map(transformCampaign)
}

export async function getAdCampaignStats(campaignId: string): Promise<AdCampaignStats> {
  const { data, error } = await supabase.rpc('get_ad_campaign_stats', {
    p_campaign_id: campaignId,
  })
  if (error) {
    logger.error('Error fetching campaign stats', error)
    throw error
  }
  const row = Array.isArray(data) ? data[0] : data
  return transformStats(row)
}

export async function toggleAdCampaign(campaignId: string, action: 'pause' | 'resume'): Promise<void> {
  const { error } = await supabase.rpc('toggle_ad_campaign', {
    p_campaign_id: campaignId,
    p_action: action,
  })
  if (error) {
    logger.error('Error toggling ad campaign', error)
    throw error
  }
}

// ─── Feed ads (for display) ───────────────────────────────

export async function getFeedAds(
  type: 'feed_article' | 'feed_discussion' = 'feed_article',
  realmId?: string | null,
  limit: number = 3,
): Promise<FeedAd[]> {
  console.log('[getFeedAds V3] called', { type, realmId, limit })
  // Direct query instead of RPC — avoids PostgREST schema cache issues
  const { data, error } = await supabase
    .from('ad_campaigns')
    .select('id, title, content, link_url, image_url, banner_size, starts_at, ends_at, target_realm_id, advertisers(company_name)')
    .in('status', ['approved', 'active'])
    .eq('type', type)
    .order('created_at', { ascending: false })
    .limit(limit * 2) // fetch extra, filter on client

  console.log('[getFeedAds] raw response', { type, realmId, dataLen: data?.length, error, data })
  if (error) {
    logger.error('Error fetching feed ads', error)
    return []
  }

  // Client-side filtering for date ranges and realm targeting
  const filtered = (data ?? []).filter((raw: any) => {
    // starts_at check: null or past
    if (raw.starts_at && new Date(raw.starts_at) > new Date()) return false
    // ends_at check: null or future
    if (raw.ends_at && new Date(raw.ends_at) < new Date()) return false
    // realm targeting: null (all realms) or matches
    if (realmId && raw.target_realm_id && raw.target_realm_id !== realmId) return false
    return true
  }).slice(0, limit)

  return filtered.map((raw: any) => ({
    id: String(raw.id),
    title: raw.title,
    content: raw.content,
    linkUrl: raw.link_url ?? null,
    imageUrl: raw.image_url ?? null,
    bannerSize: raw.banner_size ?? null,
    advertiserName: raw.advertisers?.company_name ?? '',
    isAd: true as const,
  }))
}

export async function getNotificationAds(limit: number = 5): Promise<FeedAd[]> {
  const { data, error } = await supabase.rpc('get_notification_ads', {
    p_limit: limit,
  })
  if (error) {
    logger.error('Error fetching notification ads', error)
    return []
  }
  return (data ?? []).map(transformFeedAd)
}

export async function recordAdImpression(
  campaignId: string,
  context: 'notification' | 'feed' | 'profile' | 'home',
  clicked: boolean = false,
): Promise<void> {
  const { error } = await supabase.rpc('record_ad_impression', {
    p_campaign_id: campaignId,
    p_context: context,
    p_clicked: clicked,
  })
  if (error) {
    logger.error('Error recording ad impression', error)
  }
}

// ─── Advertiser Balance Top-Up (Platega) ──────────────────

async function getAccessToken(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.access_token) return session.access_token

  return new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => {
      sub.unsubscribe()
      reject(new Error('Auth session not available'))
    }, 5000)

    const { data: { subscription: sub } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        clearTimeout(timeout)
        sub.unsubscribe()
        resolve(session.access_token)
      }
    })
  })
}

export interface TopUpResponse {
  confirmation_url: string
  top_up_id: string
}

export async function topUpAdvertiserBalance(
  amount: number,
  returnUrl: string
): Promise<TopUpResponse> {
  const token = await getAccessToken()

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/top-up-advertiser-balance`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount, return_url: returnUrl }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    const errorMessage = data?.error || `Request failed with status ${response.status}`
    logger.error('top-up-advertiser-balance error:', errorMessage)
    throw new Error(errorMessage)
  }

  return data as TopUpResponse
}
