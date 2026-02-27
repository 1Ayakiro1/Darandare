import { lazy, Suspense } from 'react'

const CommunityHubPage = lazy(() => import('@/pages/CommunityHubPage'))

export default function CommunityIndex() {
  return (
    <Suspense fallback={null}>
      <CommunityHubPage />
    </Suspense>
  )
}
