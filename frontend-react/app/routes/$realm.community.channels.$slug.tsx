import { lazy, Suspense } from 'react'

const ChannelPage = lazy(() => import('@/pages/ChannelPage'))

export default function ChannelBySlugRoute() {
  return (
    <Suspense fallback={null}>
      <ChannelPage />
    </Suspense>
  )
}
