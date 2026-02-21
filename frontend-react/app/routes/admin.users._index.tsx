import { lazy, Suspense } from 'react'
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))
export default function AdminUsersIndex() {
  return <Suspense fallback={null}><AdminUsersPage /></Suspense>
}
