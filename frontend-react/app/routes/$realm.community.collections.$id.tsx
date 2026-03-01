import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

const CollectionDetailPage = lazy(() => import('@/pages/CollectionDetailPage'))

export default function CommunityCollectionById() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <CollectionDetailPage />
      </Suspense>
    </ProtectedRoute>
  )
}
