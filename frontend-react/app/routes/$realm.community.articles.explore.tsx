import { lazy, Suspense } from 'react'
const ExplorePage = lazy(() => import('@/pages/ExplorePage'))
export default function ArticlesExplore() {
  return <Suspense fallback={null}><ExplorePage /></Suspense>
}
