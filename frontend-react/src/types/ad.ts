export type AdCampaignType = 'notification' | 'feed_article' | 'feed_discussion' | 'profile_banner' | 'home_banner'
export type AdPricingModel = 'fixed' | 'daily'
export type AdCampaignStatus = 'draft' | 'pending' | 'approved' | 'active' | 'paused' | 'completed' | 'rejected'
export type BannerSize = 'small' | 'medium' | 'large'

export interface Advertiser {
  id: string
  userId: string
  companyName: string
  websiteUrl?: string | null
  balance: number
  isVerified: boolean
  createdAt: string
}

export interface AdCampaign {
  id: string
  type: AdCampaignType
  title: string
  content: string
  linkUrl?: string | null
  imageUrl?: string | null
  bannerSize?: BannerSize | null
  pricingModel: AdPricingModel
  price: number
  targetRealmId?: string | null
  targetHubs: string[]
  status: AdCampaignStatus
  rejectionReason?: string | null
  impressions: number
  clicks: number
  startsAt?: string | null
  endsAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface AdCampaignStats {
  campaignId: string
  campaignTitle: string
  campaignStatus: AdCampaignStatus
  campaignType: AdCampaignType
  totalImpressions: number
  totalClicks: number
  ctr: number
  impressionsToday: number
  clicksToday: number
  impressionsLast7d: number
  clicksLast7d: number
  dailyStats: Array<{ date: string; impressions: number; clicks: number }>
}

export interface FeedAd {
  id: string
  title: string
  content: string
  linkUrl?: string | null
  imageUrl?: string | null
  advertiserName: string
  bannerSize?: BannerSize | null
  isAd: true
}

export interface CreateAdCampaignInput {
  type: AdCampaignType
  title: string
  content: string
  linkUrl?: string | null
  imageUrl?: string | null
  bannerSize?: BannerSize | null
  pricingModel: AdPricingModel
  price: number
  targetRealmId?: string | null
  targetHubs?: string[]
  startsAt?: string | null
  endsAt?: string | null
}

export const AD_TYPE_LABEL_KEYS: Record<AdCampaignType, string> = {
  notification: 'settings.advertising.types.notification',
  feed_article: 'settings.advertising.types.feedArticle',
  feed_discussion: 'settings.advertising.types.feedDiscussion',
  profile_banner: 'settings.advertising.types.profileBanner',
  home_banner: 'settings.advertising.types.homeBanner',
}

export const AD_PRICING_LABEL_KEYS: Record<AdPricingModel, string> = {
  fixed: 'settings.advertising.pricing.fixed',
  daily: 'settings.advertising.pricing.daily',
}

export const AD_STATUS_LABEL_KEYS: Record<AdCampaignStatus, string> = {
  draft: 'settings.advertising.statuses.draft',
  pending: 'settings.advertising.statuses.pending',
  approved: 'settings.advertising.statuses.approved',
  active: 'settings.advertising.statuses.active',
  paused: 'settings.advertising.statuses.paused',
  completed: 'settings.advertising.statuses.completed',
  rejected: 'settings.advertising.statuses.rejected',
}

export const BANNER_SIZE_LABEL_KEYS: Record<BannerSize, string> = {
  small: 'settings.advertising.bannerSizes.small',
  medium: 'settings.advertising.bannerSizes.medium',
  large: 'settings.advertising.bannerSizes.large',
}

export const BANNER_SIZE_HEIGHTS: Record<BannerSize, number> = {
  small: 100,
  medium: 160,
  large: 220,
}

// Legacy aliases for backward compat — will be removed
export const AD_TYPE_LABELS = AD_TYPE_LABEL_KEYS
export const AD_PRICING_LABELS = AD_PRICING_LABEL_KEYS
export const AD_STATUS_LABELS = AD_STATUS_LABEL_KEYS

export const AD_STATUS_COLORS: Record<AdCampaignStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  approved: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  active: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  paused: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  completed: 'bg-muted text-muted-foreground',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
}
