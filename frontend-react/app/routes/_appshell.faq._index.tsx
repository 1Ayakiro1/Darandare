import { lazy, Suspense } from 'react'
import { ProtectedSection } from '@/components/ProtectedSection'
const FAQPage = lazy(() => import('@/pages/FAQPage'))
export default function FAQIndex() {
  return (
    <ProtectedSection adminOnly>
      <Suspense fallback={null}><FAQPage /></Suspense>
    </ProtectedSection>
  )
}
