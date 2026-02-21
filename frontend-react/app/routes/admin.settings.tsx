import { lazy, Suspense } from 'react'
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'))
export default function AdminSettings() {
  return <Suspense fallback={null}><AdminSettingsPage /></Suspense>
}
