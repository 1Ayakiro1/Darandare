import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

const CreateBlogPage = lazy(() => import('@/pages/CreateBlogPage'))

export default function CreateBlogRoute() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <CreateBlogPage />
      </Suspense>
    </ProtectedRoute>
  )
}
