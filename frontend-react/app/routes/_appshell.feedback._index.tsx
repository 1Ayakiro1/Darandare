import { lazy, Suspense } from 'react'
const FeedbackPage = lazy(() => import('@/pages/FeedbackPage'))
export default function FeedbackIndex() {
  return <Suspense fallback={null}><FeedbackPage /></Suspense>
}
