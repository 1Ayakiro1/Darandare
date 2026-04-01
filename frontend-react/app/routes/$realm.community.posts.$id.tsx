import { lazy, Suspense } from 'react'
import type { LoaderFunctionArgs, MetaFunction } from 'react-router'
import { redirect } from 'react-router'
import { getPost } from '@/api/posts'
import { getRealms } from '@/api/realms'
import { isValidRealmSlug } from '@/lib/realms'
import type { Post } from '@/types/post'

const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'))

async function loadPost(id: string, realmSlug: string) {
  try {
    const post = await getPost(id)
    const realms = await getRealms()
    const postRealm = realms.find((r) => r.id === post.realm_id)
    // Redirect to the post's realm URL if current URL realm differs (keeps URL in sync with content).
    if (postRealm && postRealm.slug !== realmSlug) {
      throw redirect(`/${postRealm.slug}/community/posts/${id}`)
    }
    return { post }
  } catch (e) {
    if (e instanceof Response) throw e
    throw new Response(null, { status: 404 })
  }
}
export async function clientLoader({ params }: LoaderFunctionArgs) {
  const id = params.id
  if (!id) throw new Response(null, { status: 404 })
  const realmSlug = params.realm
  if (!realmSlug || !isValidRealmSlug(realmSlug)) throw new Response(null, { status: 404 })
  return loadPost(id, realmSlug)
}

function getBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin
  return (import.meta as any).env?.SITE_URL ?? ''
}

export const meta: MetaFunction = ({ data }) => {
  const p = (data as { post?: Post } | undefined)?.post
  if (!p) return [{ title: 'Post | Darandare' }]
  const title = p.title ?? p.content?.slice(0, 60) ?? 'Post'
  const description = (p.content ?? '').slice(0, 160)
  const url = `${getBaseUrl()}/community/posts/${p.id}`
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

export default function PostById() {
  return (
    <Suspense fallback={null}>
      <PostDetailPage />
    </Suspense>
  )
}
