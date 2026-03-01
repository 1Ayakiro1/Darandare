import { Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import ReadingListPage from '@/pages/ReadingListPage'

export default function CommunityReadingList() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <ReadingListPage />
      </Suspense>
    </ProtectedRoute>
  )
}
