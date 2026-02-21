import { lazy, Suspense } from 'react'
const AdminUserDetailPage = lazy(() => import('@/pages/admin/AdminUserDetailPage'))
export default function AdminUserById() {
  return <Suspense fallback={null}><AdminUserDetailPage /></Suspense>
}
