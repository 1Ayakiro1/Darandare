import { lazy, Suspense } from 'react'

const PostsCatalogPage = lazy(() => import('@/pages/PostsCatalogPage'))

export default function PostsCatalogRoute() {
  return (
    <Suspense fallback={null}>
      <PostsCatalogPage />
    </Suspense>
  )
}
