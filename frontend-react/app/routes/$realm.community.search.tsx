import { lazy, Suspense } from 'react'

const SearchPage = lazy(() => import('@/pages/SearchPage'))

export default function CommunitySearch() {
  return (
    <Suspense fallback={null}>
      <SearchPage />
    </Suspense>
  )
}
