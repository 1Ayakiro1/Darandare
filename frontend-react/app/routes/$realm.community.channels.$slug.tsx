import { lazy, Suspense } from 'react'

const BlogPage = lazy(() => import('@/pages/BlogPage'))

export default function ChannelBySlugRoute() {
  return (
    <Suspense fallback={null}>
      <BlogPage />
    </Suspense>
  )
}
