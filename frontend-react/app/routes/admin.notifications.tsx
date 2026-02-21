import { lazy, Suspense } from 'react'
const AdminNotificationsPage = lazy(() => import('@/pages/admin/AdminNotificationsPage'))
export default function AdminNotifications() {
  return <Suspense fallback={null}><AdminNotificationsPage /></Suspense>
}
