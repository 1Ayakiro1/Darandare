import { lazy, Suspense } from 'react'
const AdminSubscriptionsPage = lazy(() => import('@/pages/admin/AdminSubscriptionsPage'))
export default function AdminSubscriptions() {
  return <Suspense fallback={null}><AdminSubscriptionsPage /></Suspense>
}
