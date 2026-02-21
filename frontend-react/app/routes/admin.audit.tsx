import { lazy, Suspense } from 'react'
const AdminAuditPage = lazy(() => import('@/pages/admin/AdminAuditPage'))
export default function AdminAudit() {
  return <Suspense fallback={null}><AdminAuditPage /></Suspense>
}
