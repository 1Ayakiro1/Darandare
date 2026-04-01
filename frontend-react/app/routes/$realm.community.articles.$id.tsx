import { lazy, Suspense } from 'react'
import type { LoaderFunctionArgs, MetaFunction } from 'react-router'
import { getArticle } from '@/api/articles'
import { getRealms } from '@/api/realms'
import { isValidRealmSlug } from '@/lib/realms'
import type { Article } from '@/types/article'

const ArticlePage = lazy(() => import('@/pages/ArticlePage'))

async function resolveRealmIdFromParams(params: LoaderFunctionArgs['params']): Promise<string> {
  const realmSlug = params.realm
  if (!realmSlug || !isValidRealmSlug(realmSlug)) {
    throw new Response(null, { status: 404 })
  }

  const realms = await getRealms()
  const realm = realms.find((r) => r.slug === realmSlug)
  if (!realm) {
    throw new Response(null, { status: 404 })
  }

  return realm.id
}

async function loadArticle(id: string, realmId: string) {
  try {
    const article = await getArticle(id, { realmId })
    return { article }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes('not found') || msg.includes('Not found')) {
      throw new Response(null, { status: 404 })
    }
    throw e
  }
}

// loader runs only when ssr: true (Phase 3); in SPA only clientLoader is used
export async function clientLoader({ params }: LoaderFunctionArgs) {
  const id = params.id
  if (!id) throw new Response(null, { status: 404 })
  const realmId = await resolveRealmIdFromParams(params)
  return loadArticle(id, realmId)
}

function getBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin
  return (import.meta as any).env?.SITE_URL ?? ''
}

export const meta: MetaFunction = ({ data }) => {
  const a = (data as { article?: Article } | undefined)?.article
  if (!a) return [{ title: 'Article | Darandare' }]
  const title = a.title ?? 'Article'
  const description = (a.excerpt ?? '').slice(0, 160)
  const image = a.previewImage ?? (a.author as any)?.coverImageUrl ?? ''
  const url = `${getBaseUrl()}/community/articles/${a.id}`
  return [
    { title: `${title} | Darandare` },
    { name: 'description', content: description || title },
    ...(image ? [{ property: 'og:image', content: image }] : []),
    { property: 'og:title', content: title },
    { property: 'og:description', content: description || title },
    { property: 'og:url', content: url },
    { property: 'og:type', content: 'article' },
    { tagName: 'link', rel: 'canonical', href: url },
  ]
}

export default function ArticleById() {
  return (
    <Suspense fallback={null}>
      <ArticlePage />
    </Suspense>
  )
}
