import { lazy, Suspense } from 'react'

const HomePage = lazy(() => import('@/pages/HomePage'))

export default function ArticlesIndex() {
  return (
    <Suspense fallback={null}>
      <HomePage />
    </Suspense>
  )
}
