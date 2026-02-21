import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const CreateDiscussionPage = lazy(() => import('@/pages/CreateDiscussionPage'))
export default function CommunityDiscussionsCreate() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><CreateDiscussionPage /></Suspense>
    </ProtectedRoute>
  )
}
