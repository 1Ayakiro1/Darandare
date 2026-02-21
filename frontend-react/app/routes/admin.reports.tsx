import { lazy, Suspense } from 'react'
const AdminReportsPage = lazy(() => import('@/pages/admin/AdminReportsPage'))
export default function AdminReports() {
  return <Suspense fallback={null}><AdminReportsPage /></Suspense>
}
