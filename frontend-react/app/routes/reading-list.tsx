import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
const ReadingListPage = lazy(() => import('@/pages/ReadingListPage'))
export default function ReadingList() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}><ReadingListPage /></Suspense>
    </ProtectedRoute>
  )
}
