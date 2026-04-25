/**
 * Hook that fetches feed ads and interleaves them into an items list.
 * Ads are inserted every `interval` items. If no active ads exist, returns the original list unchanged.
 * Uses useEffect+useState instead of React Query to avoid caching issues.
 */
import { useState, useEffect } from 'react'
import { getFeedAds } from '@/api/ads'
import type { FeedAd } from '@/types/ad'
import { useRealmId } from '@/hooks/useRealm'
import { useSubscriptionStore } from '@/stores/subscriptionStore'

const AD_INTERVAL = 5 // Insert an ad every N items
const FIRST_AD_AFTER = 3 // Insert first ad after N items
const MAX_ADS = 3 // Max ads in a single feed

interface FeedItemWithAd<T> {
  type: 'item'
  data: T
}

interface FeedAdItem {
  type: 'ad'
  data: FeedAd
}

export type FeedEntry<T> = FeedItemWithAd<T> | FeedAdItem

export function useFeedAds<T>(
  items: T[],
  adType: 'feed_article' | 'feed_discussion' = 'feed_article',
  options?: {
    interval?: number
    maxAds?: number
    enabled?: boolean
  }
): FeedEntry<T>[] {
  const realmId = useRealmId()
  const isVoyager = useSubscriptionStore((s) => s.isVoyager())
  const maxAds = options?.maxAds ?? MAX_ADS
  const enabled = options?.enabled !== false && items.length > 0 && !isVoyager

  const [ads, setAds] = useState<FeedAd[]>([])

  useEffect(() => {
    if (!enabled) {
      setAds([])
      return
    }
    console.log('[useFeedAds] fetching ads...', { adType, realmId, maxAds })
    getFeedAds(adType, realmId, maxAds)
      .then((result) => {
        console.log('[useFeedAds] got ads:', result.length, result)
        setAds(result)
      })
      .catch((err) => {
        console.error('[useFeedAds] error:', err)
        setAds([])
      })
  }, [adType, realmId, maxAds, enabled])

  console.log('[useFeedAds]', { adType, realmId, adsCount: ads.length, itemsCount: items.length, enabled })

  // No ads → return original items wrapped
  if (ads.length === 0) {
    return items.map((data) => ({ type: 'item' as const, data }))
  }

  // Interleave ads into items
  const result: FeedEntry<T>[] = []
  let adIndex = 0
  let itemsSinceLastAd = 0

  for (let i = 0; i < items.length; i++) {
    result.push({ type: 'item', data: items[i] })
    itemsSinceLastAd++

    const nextAdAfter = adIndex === 0 ? FIRST_AD_AFTER : AD_INTERVAL
    if (
      itemsSinceLastAd >= nextAdAfter &&
      i < items.length - 1 &&
      adIndex < ads.length
    ) {
      result.push({ type: 'ad', data: ads[adIndex] })
      adIndex++
      itemsSinceLastAd = 0
    }
  }

  return result
}
