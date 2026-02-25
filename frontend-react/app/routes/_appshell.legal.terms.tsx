import { lazy, Suspense } from 'react'

const TermsOfServicePage = lazy(() => import('@/pages/TermsOfServicePage'))

export default function LegalTerms() {
  return (
    <Suspense fallback={null}>
      <TermsOfServicePage />
    </Suspense>
  )
}
