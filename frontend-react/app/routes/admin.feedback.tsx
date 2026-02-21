import { lazy, Suspense } from 'react'
const AdminFeedbackPage = lazy(() => import('@/pages/admin/AdminFeedbackPage'))
export default function AdminFeedback() {
  return <Suspense fallback={null}><AdminFeedbackPage /></Suspense>
}
