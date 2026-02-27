import { lazy, Suspense } from 'react'
import type { LoaderFunctionArgs, MetaFunction } from 'react-router'
import { getPost } from '@/api/posts'
import type { Post } from '@/types/post'

const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'))

async function loadPost(id: string) {
  try {
    const post = await getPost(id)
    return { post }
  } catch {
    throw new Response(null, { status: 404 })
  }
}

export async function clientLoader({ params }: LoaderFunctionArgs) {
  const id = params.id
  if (!id) throw new Response(null, { status: 404 })
  return loadPost(id)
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
