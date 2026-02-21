import { lazy, Suspense } from 'react'
const TrendingPage = lazy(() => import('@/pages/TrendingPage'))
export default function ArticlesTrending() {
  return <Suspense fallback={null}><TrendingPage /></Suspense>
}
