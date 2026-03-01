import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

const AchievementsPage = lazy(() => import('@/pages/AchievementsPage'))

export default function AchievementsRoute() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <AchievementsPage />
      </Suspense>
    </ProtectedRoute>
  )
}
