import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const CreateArticlePage = lazy(() => import('@/pages/CreateArticlePage'))
export default function ArticlesCreate() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><CreateArticlePage /></Suspense>
    </ProtectedRoute>
  )
}
