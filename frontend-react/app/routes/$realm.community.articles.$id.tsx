import type { LoaderFunctionArgs, MetaFunction } from 'react-router'
import { Outlet } from 'react-router'
import { getRealms } from '@/api/realms'
import { isValidRealmSlug } from '@/lib/realms'
import type { Article } from '@/types/article'

// Функции оставлены для будущего использования с SSR
// TODO: Использовать эти функции при включении SSR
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

// TODO: Использовать эту функцию при включении SSR для предзагрузки данных
async function loadArticle(_id: string, _realmId: string) {
  try {
    // const article = await getArticle(id, { realmId })
    // return { article }
    return { article: null }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes('not found') || msg.includes('Not found')) {
      throw new Response(null, { status: 404 })
    }
    throw e
  }
}

// Убираем clientLoader чтобы избежать дублирования запросов с ArticlePage
// export async function clientLoader({ params }: LoaderFunctionArgs) {
//   const id = params.id
//   if (!id) throw new Response(null, { status: 404 })
//   const realmId = await resolveRealmIdFromParams(params)
//   return loadArticle(id, realmId)
// }

function getBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin
  return (import.meta as any).env?.SITE_URL ?? ''
}

export const meta: MetaFunction = ({ data }) => {
  const a = (data as { article?: Article } | undefined)?.article
  if (!a) return [{ title: 'Article | Darandare' }]
  const title = a.title ?? 'Article'
  const description = (a.excerpt ?? '').slice(0, 160)
  const image = a.previewImage ?? (a.author as any)?.coverImageUrl ?? `${getBaseUrl()}/nothing_image_preview.png`
  const url = `${getBaseUrl()}/community/articles/${a.id}`
  return [
    { title: `${title} | Darandare` },
    { name: 'description', content: description || title },
    { property: 'og:image', content: image },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description || title },
    { property: 'og:url', content: url },
    { property: 'og:type', content: 'article' },
    { tagName: 'link', rel: 'canonical', href: url },
  ]
}

export default function ArticleByIdLayout() {
  return <Outlet />
}
