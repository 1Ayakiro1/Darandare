import { lazy, Suspense } from 'react'
const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'))
export default function PostByIdLegacy() {
  return <Suspense fallback={null}><PostDetailPage /></Suspense>
}
