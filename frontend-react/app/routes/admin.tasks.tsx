import { lazy, Suspense } from 'react'
const AdminTasksPage = lazy(() => import('@/pages/admin/AdminTasksPage'))
export default function AdminTasks() {
  return <Suspense fallback={null}><AdminTasksPage /></Suspense>
}
