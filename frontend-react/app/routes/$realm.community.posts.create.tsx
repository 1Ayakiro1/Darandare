import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

const CreatePostPage = lazy(() => import('@/pages/CreatePostPage'))

export default function PostsCreate() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <CreatePostPage />
      </Suspense>
    </ProtectedRoute>
  )
}
