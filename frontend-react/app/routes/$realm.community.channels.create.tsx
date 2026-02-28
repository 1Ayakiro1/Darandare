import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

const CreateBlogPage = lazy(() => import('@/pages/CreateBlogPage'))

export default function CreateChannelRoute() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <CreateBlogPage />
      </Suspense>
    </ProtectedRoute>
  )
}
