import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const EditArticlePage = lazy(() => import('@/pages/EditArticlePage'))
export default function ArticleEdit() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><EditArticlePage /></Suspense>
    </ProtectedRoute>
  )
}
