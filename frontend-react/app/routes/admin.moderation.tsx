import { lazy, Suspense } from 'react'
const AdminModerationQueuePage = lazy(() => import('@/pages/admin/AdminModerationQueuePage'))
export default function AdminModeration() {
  return <Suspense fallback={null}><AdminModerationQueuePage /></Suspense>
}
