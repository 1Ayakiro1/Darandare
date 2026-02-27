import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'))
export default function CommunityNotifications() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><NotificationsPage /></Suspense>
    </ProtectedRoute>
  )
}
