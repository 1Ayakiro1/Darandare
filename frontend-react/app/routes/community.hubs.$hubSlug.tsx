import { lazy, Suspense } from 'react'
const HubPage = lazy(() => import('@/pages/HubPage'))
export default function HubBySlug() {
  return <Suspense fallback={null}><HubPage /></Suspense>
}
