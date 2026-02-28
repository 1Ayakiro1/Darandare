import { create } from 'zustand'
import type { Subscription, Payment } from '@/types/subscription'
import { getSubscription } from '@/api/subscription'
import { logger } from '@/lib/logger'

/** How long cached subscription data is considered fresh (ms) */
const STALE_TIME_MS = 5 * 60 * 1000 // 5 minutes

interface SubscriptionState {
  subscription: Subscription | null
  payments: Payment[]
  loading: boolean
  error: string | null
  /** Timestamp of last successful fetch */
  lastFetchedAt: number | null

  /** Whether the user has an active Voyager subscription */
  isVoyager: () => boolean

  /** Days remaining on the current subscription period */
  daysLeft: () => number

  /**
   * Fetch subscription data from server.
   * Skips fetch if data was loaded less than STALE_TIME_MS ago (unless force=true).
   * Optionally verify a pending payment via YooKassa API.
   */
  fetchSubscription: (verifyPaymentId?: string, force?: boolean) => Promise<void>

  /** Update subscription locally (e.g. after payment) */
  setSubscription: (subscription: Subscription | null) => void

  /** Clear subscription state (e.g. on logout) */
  clear: () => void
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  subscription: null,
  payments: [],
  loading: false,
  error: null,
  lastFetchedAt: null,

  isVoyager: () => {
    const sub = get().subscription
    if (!sub) return false
    return sub.status === 'active' && new Date(sub.current_period_end) > new Date()
  },

  daysLeft: () => {
    const sub = get().subscription
    if (!sub || sub.status !== 'active') return 0
    const end = new Date(sub.current_period_end)
    const now = new Date()
    const diff = end.getTime() - now.getTime()
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
  },

  fetchSubscription: async (verifyPaymentId?: string, force?: boolean) => {
    if (get().loading) return

    // Skip refetch if data is still fresh (unless forced or verifying a payment)
    const { lastFetchedAt } = get()
    if (!force && !verifyPaymentId && lastFetchedAt) {
      const age = Date.now() - lastFetchedAt
      if (age < STALE_TIME_MS) {
        return
      }
    }

    set({ loading: true, error: null })
    try {
      const data = await getSubscription(verifyPaymentId)
      set({
        subscription: data.subscription,
        payments: data.payments,
        loading: false,
        lastFetchedAt: Date.now(),
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch subscription'
      const isAuthUnavailable = message.includes('Auth session not available') || message.includes('Not authenticated')
      if (isAuthUnavailable) {
        logger.debug('Fetch subscription skipped: no auth session')
      } else {
        logger.warn('Failed to fetch subscription:', message)
      }
      set({ loading: false, error: isAuthUnavailable ? null : message })
    }
  },

  setSubscription: (subscription) => {
    set({ subscription })
  },

  clear: () => {
    set({ subscription: null, payments: [], loading: false, error: null, lastFetchedAt: null })
  },
}))
