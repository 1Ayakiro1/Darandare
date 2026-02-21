import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const CollectionDetailPage = lazy(() => import('@/pages/CollectionDetailPage'))
export default function CollectionById() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><CollectionDetailPage /></Suspense>
    </ProtectedRoute>
  )
}
