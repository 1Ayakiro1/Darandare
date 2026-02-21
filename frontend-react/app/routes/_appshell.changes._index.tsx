import { lazy, Suspense } from 'react'
const ChangesPage = lazy(() => import('@/pages/ChangesPage'))
export default function ChangesIndex() {
  return <Suspense fallback={null}><ChangesPage /></Suspense>
}
