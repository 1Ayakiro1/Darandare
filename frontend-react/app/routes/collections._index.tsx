import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const CollectionsListPage = lazy(() => import('@/pages/CollectionsListPage'))
export default function CollectionsIndex() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><CollectionsListPage /></Suspense>
    </ProtectedRoute>
  )
}
