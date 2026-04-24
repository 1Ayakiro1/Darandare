import { useQuery } from '@tanstack/react-query'
import { adminPanelApi } from '@/api/adminPanel'
import { useAdminRole } from '@/hooks/useAdminRole'
import type { DashboardStats } from '@/types/admin'

const STALE_TIME = 2 * 60 * 1000
const GC_TIME = 10 * 60 * 1000

/**
 * Fetches admin dashboard stats (pending moderation, open reports) for badges.
 * Only runs when user has moderator+ role to avoid exposing admin API to regular users.
 */
export function useAdminStats() {
  const { isModerator } = useAdminRole()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'dashboard.stats'],
    queryFn: () => adminPanelApi<DashboardStats>('dashboard.stats'),
    enabled: isModerator,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })

  const pendingCount = data?.pendingModeration ?? 0
  const reportsCount = data?.openReports ?? 0
  const pendingAdsCount = data?.pendingAds ?? 0
  const totalBadge = pendingCount + reportsCount + pendingAdsCount

  return {
    pendingCount,
    reportsCount,
    pendingAdsCount,
    totalBadge,
    isLoading,
    isError,
  }
}
