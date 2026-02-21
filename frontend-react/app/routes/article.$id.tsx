import { lazy, Suspense } from 'react'
const ArticlePage = lazy(() => import('@/pages/ArticlePage'))
export default function ArticleByIdLegacy() {
  return <Suspense fallback={null}><ArticlePage /></Suspense>
}
