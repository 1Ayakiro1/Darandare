import { lazy, Suspense } from 'react'
const AdminContentPage = lazy(() => import('@/pages/admin/AdminContentPage'))
export default function AdminContent() {
  return <Suspense fallback={null}><AdminContentPage /></Suspense>
}
