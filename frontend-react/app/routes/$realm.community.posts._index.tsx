import { lazy, Suspense } from 'react'
import { ProtectedSection } from '@/components/ProtectedSection'
const PostsPage = lazy(() => import('@/pages/PostsPage'))
export default function PostsIndex() {
  return (
    <ProtectedSection adminOnly>
      <Suspense fallback={null}><PostsPage /></Suspense>
    </ProtectedSection>
  )
}
