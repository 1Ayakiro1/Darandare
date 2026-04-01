import { lazy, Suspense } from 'react'
import type { LoaderFunctionArgs, MetaFunction } from 'react-router'
import { getDiscussion } from '@/api/discussions'
import { getRealms } from '@/api/realms'
import { isValidRealmSlug } from '@/lib/realms'
import type { Discussion } from '@/types/discussion'

const DiscussionDetailPage = lazy(() => import('@/pages/DiscussionDetailPage'))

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

async function loadDiscussion(id: string, realmId: string) {
  try {
    const discussion = await getDiscussion(id, { realmId })
    return { discussion }
  } catch {
    throw new Response(null, { status: 404 })
  }
}
export async function clientLoader({ params }: LoaderFunctionArgs) {
  const id = params.id
  if (!id) throw new Response(null, { status: 404 })
  const realmId = await resolveRealmIdFromParams(params)
  return loadDiscussion(id, realmId)
}

function getBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin
  return (import.meta as any).env?.SITE_URL ?? ''
}

export const meta: MetaFunction = ({ data }) => {
  const d = (data as { discussion?: Discussion } | undefined)?.discussion
  if (!d) return [{ title: 'Discussion | Darandare' }]
  const title = d.title ?? 'Discussion'
  const description = (d.content ?? '').slice(0, 160)
  const url = `${getBaseUrl()}/community/discussions/${d.id}`
  return [
    { title: `${title} | Darandare` },
    { name: 'description', content: description || title },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description || title },
    { property: 'og:url', content: url },
    { property: 'og:type', content: 'article' },
    { tagName: 'link', rel: 'canonical', href: url },
  ]
}

export default function DiscussionById() {
  return (
    <Suspense fallback={null}>
      <DiscussionDetailPage />
    </Suspense>
  )
}
