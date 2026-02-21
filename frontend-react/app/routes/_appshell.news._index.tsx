import { lazy, Suspense } from 'react'
const NewsPage = lazy(() => import('@/pages/NewsPage'))
export default function NewsIndex() {
  return <Suspense fallback={null}><NewsPage /></Suspense>
}
