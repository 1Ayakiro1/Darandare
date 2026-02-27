import { lazy, Suspense } from 'react'

const PricingPage = lazy(() => import('@/pages/PricingPage'))

export default function PricingRoute() {
  return (
    <Suspense fallback={null}>
      <PricingPage />
    </Suspense>
  )
}
