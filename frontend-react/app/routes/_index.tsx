import { lazy, Suspense } from 'react'
import type { MetaFunction } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'

const ForumLandingPage = lazy(() => import('@/pages/ForumLandingPage'))

// Same meta on server and client to avoid head hydration mismatch (no Helmet on page).
const SEO_TITLE = 'Aetheris — IT Forum'
const SEO_DESCRIPTION =
  'Our community is the embodiment of eternity, boundless and multifaceted. Articles, tutorials, gamification. Join developers, scientists, gamers.'

/** Absolute base URL for OG/canonical. Prefer VITE_FRONTEND_URL in build; fallback to origin in browser. */
function getLandingBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin
  return import.meta.env.VITE_FRONTEND_URL ?? ''
}

/** OG image path (public). Prefer 1200×630 og-image.png when available; fallback to icon. */
const SEO_OG_IMAGE_PATH = '/icon-512x512.png'
const SEO_OG_IMAGE_WIDTH = 512
const SEO_OG_IMAGE_HEIGHT = 512
const SEO_OG_IMAGE_ALT = 'Aetheris — IT Forum'

export const meta: MetaFunction = () => {
  const base = getLandingBaseUrl()
  const baseTrimmed = base ? base.replace(/\/$/, '') : ''
  const canonicalUrl = baseTrimmed || ''
  const imageUrl = baseTrimmed ? `${baseTrimmed}${SEO_OG_IMAGE_PATH}` : ''
  const descriptors: ReturnType<MetaFunction> = [
    { title: SEO_TITLE },
    { name: 'description', content: SEO_DESCRIPTION },
    { property: 'og:title', content: SEO_TITLE },
    { property: 'og:description', content: SEO_DESCRIPTION },
    { property: 'og:type', content: 'website' },
    ...(canonicalUrl ? [{ property: 'og:url', content: canonicalUrl }] : []),
    ...(imageUrl
      ? [
          { property: 'og:image', content: imageUrl },
          { property: 'og:image:width', content: String(SEO_OG_IMAGE_WIDTH) },
          { property: 'og:image:height', content: String(SEO_OG_IMAGE_HEIGHT) },
          { property: 'og:image:alt', content: SEO_OG_IMAGE_ALT },
        ]
      : []),
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: SEO_TITLE },
    { name: 'twitter:description', content: SEO_DESCRIPTION },
    ...(imageUrl ? [{ name: 'twitter:image', content: imageUrl }] : []),
    ...(canonicalUrl ? [{ tagName: 'link', rel: 'canonical', href: canonicalUrl }] : []),
  ]
  return descriptors
}

/** JSON-LD WebSite schema for landing. Rendered in body so crawlers see it. */
function LandingJsonLd() {
  const base = getLandingBaseUrl()
  if (!base) return null
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Aetheris',
    url: base,
    description: SEO_DESCRIPTION,
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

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
    <>
      <LandingJsonLd />
      <Suspense fallback={<IndexFallback />}>
        <ForumLandingPage />
      </Suspense>
    </>
  )
}
