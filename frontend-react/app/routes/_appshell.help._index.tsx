import { lazy, Suspense } from 'react'
import { ProtectedSection } from '@/components/ProtectedSection'
const InDevelopmentPage = lazy(() => import('@/pages/InDevelopmentPage'))
export default function HelpIndex() {
  return (
    <ProtectedSection adminOnly>
      <Suspense fallback={null}><InDevelopmentPage /></Suspense>
    </ProtectedSection>
  )
}
