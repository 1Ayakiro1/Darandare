import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const DraftsPage = lazy(() => import('@/pages/DraftsPage'))
export default function Drafts() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><DraftsPage /></Suspense>
    </ProtectedRoute>
  )
}
