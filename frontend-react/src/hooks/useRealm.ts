/**
 * Hooks for current realm from URL (under /:realm/ routes) and realm ID for API calls.
 */
import { useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { getRealms } from '@/api/realms'
import {
  isValidRealmSlug,
  DEFAULT_REALM_SLUG,
  type RealmSlug,
} from '@/lib/realms'
import { queryKeys } from '@/lib/queryConstants'
import { DEFAULT_GC_TIME } from '@/lib/queryConstants'

/** Current realm slug from route params when under /:realm/ (e.g. /it/community). */
export function useRealm(): RealmSlug | null {
  const { realm } = useParams<{ realm?: string }>()
  if (realm && isValidRealmSlug(realm)) return realm
  return null
}

/** Realm slug for API/query scope; falls back to default when not in a realm route. */
export function useRealmSlugOrDefault(): RealmSlug {
  const realm = useRealm()
  return realm ?? DEFAULT_REALM_SLUG
}

/** Fetch realms list (id, slug) for resolving slug → id in API calls. */
export function useRealmsQuery() {
  return useQuery({
    queryKey: queryKeys.realms(),
    queryFn: getRealms,
    staleTime: 10 * 60 * 1000,
    gcTime: DEFAULT_GC_TIME,
  })
}

/** Current realm UUID for RPCs, or null when not in a realm route / realms not loaded. */
export function useRealmId(): string | null {
  const realmSlug = useRealm()
  const { data: realms } = useRealmsQuery()
  if (!realmSlug || !realms?.length) return null
  const row = realms.find((r) => r.slug === realmSlug)
  return row?.id ?? null
}

/** Realm ID for API scope; when in a realm route returns id, otherwise null (caller may pass default). */
export function useRealmIdOrNull(): string | null {
  return useRealmId()
}

/** Base path for community routes: /:realm/community (e.g. /it/community). Use for links and navigate. */
export function useCommunityBasePath(): string {
  const realm = useRealmSlugOrDefault()
  return `/${realm}/community`
}
