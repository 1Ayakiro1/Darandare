import { useSubscriptionStore } from '@/stores/subscriptionStore'

/**
 * Convenient hook for subscription state in components.
 *
 * Usage:
 * ```tsx
 * const { isVoyager, subscription, daysLeft, isLoading } = useSubscription()
 * ```
 */
export function useSubscription() {
  const subscription = useSubscriptionStore((s) => s.subscription)
  const payments = useSubscriptionStore((s) => s.payments)
  const loading = useSubscriptionStore((s) => s.loading)
  const error = useSubscriptionStore((s) => s.error)
  const isVoyager = useSubscriptionStore((s) => s.isVoyager)
  const daysLeft = useSubscriptionStore((s) => s.daysLeft)
  const fetchSubscription = useSubscriptionStore((s) => s.fetchSubscription)

  return {
    subscription,
    payments,
    isLoading: loading,
    error,
    isVoyager: isVoyager(),
    daysLeft: daysLeft(),
    fetchSubscription,
  }
}
