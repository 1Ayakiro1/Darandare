import { lazy, Suspense } from 'react'
const AdminNewsPage = lazy(() => import('@/pages/admin/AdminNewsPage'))
export default function AdminNews() {
  return <Suspense fallback={null}><AdminNewsPage /></Suspense>
}
