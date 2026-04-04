import { lazy, Suspense } from 'react'
import { ProtectedSection } from '@/components/ProtectedSection'
const NewsPage = lazy(() => import('@/pages/NewsPage'))
export default function NewsIndex() {
  return (
    <ProtectedSection adminOnly>
      <Suspense fallback={null}><NewsPage /></Suspense>
    </ProtectedSection>
  )
}
