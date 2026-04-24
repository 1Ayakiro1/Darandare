import { lazy, Suspense } from 'react'
const AdminAdsPage = lazy(() => import('@/pages/admin/AdminAdsPage'))
export default function AdminAds() {
  return <Suspense fallback={null}><AdminAdsPage /></Suspense>
}
