import { lazy, Suspense } from 'react'
const AdminFinancePage = lazy(() => import('@/pages/admin/AdminFinancePage'))
export default function AdminFinance() {
  return <Suspense fallback={null}><AdminFinancePage /></Suspense>
}
