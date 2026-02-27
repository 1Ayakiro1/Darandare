import { lazy, Suspense } from 'react'

const ForYouPage = lazy(() => import('@/pages/ForYouPage'))

export default function ForYouRoute() {
  return (
    <Suspense fallback={null}>
      <ForYouPage />
    </Suspense>
  )
}
