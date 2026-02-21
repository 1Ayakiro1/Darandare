import { lazy, Suspense } from 'react'
const InDevelopmentPage = lazy(() => import('@/pages/InDevelopmentPage'))
export default function ExploreAchievements() {
  return <Suspense fallback={null}><InDevelopmentPage /></Suspense>
}
