import { lazy, Suspense } from 'react'
import type { LoaderFunctionArgs, MetaFunction } from 'react-router'
import { getPost } from '@/api/posts'
import { getRealms } from '@/api/realms'
import { isValidRealmSlug } from '@/lib/realms'
import type { Post } from '@/types/post'

const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'))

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

async function loadPost(id: string, realmId: string) {
  try {
    const post = await getPost(id, { realmId })
    return { post }
  } catch {
    throw new Response(null, { status: 404 })
  }
}
export async function clientLoader({ params }: LoaderFunctionArgs) {
  const id = params.id
  if (!id) throw new Response(null, { status: 404 })
  const realmId = await resolveRealmIdFromParams(params)
  return loadPost(id, realmId)
}

function getBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin
  return (import.meta as any).env?.SITE_URL ?? ''
}

export const meta: MetaFunction = ({ data }) => {
  const p = (data as { post?: Post } | undefined)?.post
  if (!p) return [{ title: 'Post | Aetheris' }]
  const title = p.title ?? p.content?.slice(0, 60) ?? 'Post'
  const description = (p.content ?? '').slice(0, 160)
  const url = `${getBaseUrl()}/community/posts/${p.id}`
  return [
    { title: `${title} | Aetheris` },
    { name: 'description', content: description || title },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description || title },
    { property: 'og:url', content: url },
    { property: 'og:type', content: 'article' },
    { tagName: 'link', rel: 'canonical', href: url },
  ]
}

export default function PostById() {
  return (
    <Suspense fallback={null}>
      <PostDetailPage />
    </Suspense>
  )
}
