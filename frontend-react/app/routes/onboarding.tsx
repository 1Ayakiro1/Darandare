import { lazy, Suspense } from 'react'
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'))
export default function Onboarding() {
  return <Suspense fallback={null}><OnboardingPage /></Suspense>
}
