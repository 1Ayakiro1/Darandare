import { lazy, Suspense } from 'react'
import type { LoaderFunctionArgs, MetaFunction } from 'react-router'
import { queryClient } from '@/lib/queryClient'
import { getRealms } from '@/api/realms'
import { getProfileHeader } from '@/api/profile'
import { isValidRealmSlug } from '@/lib/realms'
import type { ProfileHeaderResult } from '@/api/profile'

const ProfilePage = lazy(() => import('@/pages/ProfilePage'))

export async function clientLoader({ params }: LoaderFunctionArgs) {
  const realm = params.realm
  const id = params.id
  if (!realm || !isValidRealmSlug(realm) || !id) throw new Response(null, { status: 404 })
  try {
    const realms = await getRealms()
    const realmRow = realms.find((r) => r.slug === realm)
    const realmId = realmRow?.id ?? null
    if (!realmId) throw new Response(null, { status: 404 })
    const profile = await queryClient.ensureQueryData({
      queryKey: ['profile', id, realmId],
      queryFn: () => getProfileHeader(id, realmId),
    })
    return { profile, realm }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes('not found') || msg.includes('Not found')) {
      throw new Response(null, { status: 404 })
    }
    throw e
  }
}

function getBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin
  return (import.meta as any).env?.SITE_URL ?? ''
}

export const meta: MetaFunction = ({ data, params }) => {
  const p = (data as { profile?: ProfileHeaderResult; realm?: string } | undefined)?.profile
  const realm = (data as { realm?: string } | undefined)?.realm ?? params?.realm ?? 'it'
  if (!p) return [{ title: 'Profile | Darandare' }]
  const name = p.user?.nickname ?? p.user?.username ?? 'Profile'
  const title = `${name} — Darandare`
  const description = (p.user?.bio ?? '').slice(0, 160)
  const url = `${getBaseUrl()}/${realm}/profile/${p.user?.uuid ?? p.user?.id}`
  return [
    { title },
    { name: 'description', content: description || `Profile of ${name}` },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description || title },
    { property: 'og:url', content: url },
    { property: 'og:type', content: 'profile' },
    { tagName: 'link', rel: 'canonical', href: url },
  ]
}

export default function RealmProfileById() {
  return (
    <Suspense
      fallback={
        <main
          id="main"
          className="w-full min-w-0 space-y-4 sm:space-y-6 lg:space-y-6 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6"
        >
          <div className="h-64 animate-pulse rounded-lg bg-muted/50" aria-hidden />
        </main>
      }
    >
      <ProfilePage />
    </Suspense>
  )
}
