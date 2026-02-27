import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
export default function CommunitySettings() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><SettingsPage /></Suspense>
    </ProtectedRoute>
  )
}
