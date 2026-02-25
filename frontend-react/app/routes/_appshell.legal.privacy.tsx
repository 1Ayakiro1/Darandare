import { lazy, Suspense } from 'react'

const PrivacyPolicyPage = lazy(() => import('@/pages/PrivacyPolicyPage'))

export default function LegalPrivacy() {
  return (
    <Suspense fallback={null}>
      <PrivacyPolicyPage />
    </Suspense>
  )
}
