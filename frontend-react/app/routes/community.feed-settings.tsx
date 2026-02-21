import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const FeedSettingsPage = lazy(() => import('@/pages/FeedSettingsPage'))
export default function CommunityFeedSettings() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><FeedSettingsPage /></Suspense>
    </ProtectedRoute>
  )
}
