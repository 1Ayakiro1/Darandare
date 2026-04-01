import { lazy, Suspense } from 'react'
import { useAdminRole } from '@/hooks/useAdminRole'
import InDevelopmentPage from '@/pages/InDevelopmentPage'

const CommunityHubPage = lazy(() => import('@/pages/CommunityHubPage'))

export default function CommunityIndex() {
  const { isModerator, isAdmin, isOwner, effectiveRole } = useAdminRole()
  const hasAccess = isModerator || isAdmin || isOwner || effectiveRole === 'developer' || effectiveRole === 'manager'

  if (!hasAccess) {
    return <InDevelopmentPage />
  }

  return (
    <Suspense fallback={null}>
      <CommunityHubPage />
    </Suspense>
  )
}
