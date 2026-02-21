import { lazy, Suspense } from 'react'
const PostsPage = lazy(() => import('@/pages/PostsPage'))
export default function PostsIndex() {
  return <Suspense fallback={null}><PostsPage /></Suspense>
}
