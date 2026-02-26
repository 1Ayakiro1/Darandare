import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

const CreateChannelPage = lazy(() => import('@/pages/CreateChannelPage'))

export default function CreateChannelRoute() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <CreateChannelPage />
      </Suspense>
    </ProtectedRoute>
  )
}
