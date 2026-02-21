import { lazy, Suspense } from 'react'
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
export default function AdminDashboard() {
  return <Suspense fallback={null}><AdminDashboardPage /></Suspense>
}
