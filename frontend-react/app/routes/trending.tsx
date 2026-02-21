import { lazy, Suspense } from 'react'
const TrendingPage = lazy(() => import('@/pages/TrendingPage'))
export default function Trending() {
  return <Suspense fallback={null}><TrendingPage /></Suspense>
}
