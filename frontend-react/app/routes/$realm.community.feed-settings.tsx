import { Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import FeedSettingsPage from '@/pages/FeedSettingsPage'

export default function CommunityFeedSettings() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <FeedSettingsPage />
      </Suspense>
    </ProtectedRoute>
  )
}
