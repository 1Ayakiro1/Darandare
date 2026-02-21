import { lazy, Suspense } from 'react'
const SocialLinksPage = lazy(() => import('@/pages/SocialLinksPage'))
export default function SocialIndex() {
  return <Suspense fallback={null}><SocialLinksPage /></Suspense>
}
