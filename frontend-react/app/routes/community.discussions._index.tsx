import { lazy, Suspense } from 'react'
const DiscussionsPage = lazy(() => import('@/pages/DiscussionsPage'))
export default function DiscussionsIndex() {
  return <Suspense fallback={null}><DiscussionsPage /></Suspense>
}
