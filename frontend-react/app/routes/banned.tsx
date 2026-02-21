import { lazy, Suspense } from 'react'
const BannedPage = lazy(() => import('@/pages/BannedPage'))
export default function Banned() {
  return <Suspense fallback={null}><BannedPage /></Suspense>
}
