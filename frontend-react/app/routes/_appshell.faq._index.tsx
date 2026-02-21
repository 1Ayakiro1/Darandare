import { lazy, Suspense } from 'react'
const FAQPage = lazy(() => import('@/pages/FAQPage'))
export default function FAQIndex() {
  return <Suspense fallback={null}><FAQPage /></Suspense>
}
