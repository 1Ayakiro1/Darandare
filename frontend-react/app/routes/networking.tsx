import { lazy, Suspense } from 'react'
const InDevelopmentPage = lazy(() => import('@/pages/InDevelopmentPage'))
export default function Networking() {
  return <Suspense fallback={null}><InDevelopmentPage /></Suspense>
}
