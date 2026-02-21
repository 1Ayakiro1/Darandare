import { lazy, Suspense } from 'react'
const DiscussionDetailPage = lazy(() => import('@/pages/DiscussionDetailPage'))
export default function DiscussionByIdLegacy() {
  return <Suspense fallback={null}><DiscussionDetailPage /></Suspense>
}
