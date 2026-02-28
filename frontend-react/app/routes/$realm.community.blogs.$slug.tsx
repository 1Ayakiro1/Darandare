import { lazy, Suspense } from 'react'

const BlogPage = lazy(() => import('@/pages/BlogPage'))

export default function BlogBySlugRoute() {
  return (
    <Suspense fallback={null}>
      <BlogPage />
    </Suspense>
  )
}
