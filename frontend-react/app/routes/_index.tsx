import { lazy, Suspense } from 'react'
import type { MetaFunction } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'

const ForumLandingPage = lazy(() => import('@/pages/ForumLandingPage'))

// Same meta on server and client to avoid head hydration mismatch (no Helmet on page).
const SEO_TITLE = 'Aetheris — IT Forum'
const SEO_DESCRIPTION =
  'Our community is the embodiment of eternity, boundless and multifaceted. Articles, tutorials, gamification. Join developers, scientists, gamers.'

export const meta: MetaFunction = () => [
  { title: SEO_TITLE },
  { name: 'description', content: SEO_DESCRIPTION },
  { property: 'og:title', content: SEO_TITLE },
  { property: 'og:description', content: SEO_DESCRIPTION },
  { property: 'og:type', content: 'website' },
]

function IndexFallback() {
  return (
    <div className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-4 p-4">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-4 w-48" />
    </div>
  )
}

export default function IndexRoute() {
  return (
    <Suspense fallback={<IndexFallback />}>
      <ForumLandingPage />
    </Suspense>
  )
}
