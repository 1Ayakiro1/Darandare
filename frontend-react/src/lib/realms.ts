/**
 * Realms (IT, Science, Life) — constants, types, and localStorage helpers.
 * Design: docs/plans/2026-02-26-three-realms-it-science-life-design.md
 */

export const REALM_SLUGS = ['it', 'science', 'life'] as const
export type RealmSlug = (typeof REALM_SLUGS)[number]

export const REALMS: { slug: RealmSlug; name: string; sortOrder: number }[] = [
  { slug: 'it', name: 'IT', sortOrder: 0 },
  { slug: 'science', name: 'Science', sortOrder: 1 },
  { slug: 'life', name: 'Life', sortOrder: 2 },
]

export function isValidRealmSlug(slug: string): slug is RealmSlug {
  return REALM_SLUGS.includes(slug as RealmSlug)
}

export const DEFAULT_REALM_SLUG: RealmSlug = 'it'

/** localStorage key for last selected realm */
export const LAST_REALM_STORAGE_KEY = 'darandare_last_realm'

/** Read last selected realm from localStorage; returns null if missing or invalid */
export function getLastRealmSlug(): RealmSlug | null {
  if (typeof window === 'undefined') return null
  try {
    const stored = localStorage.getItem(LAST_REALM_STORAGE_KEY)
    if (stored && isValidRealmSlug(stored)) return stored
  } catch {
    // ignore
  }
  return null
}

/** Persist last selected realm to localStorage */
export function setLastRealmSlug(slug: RealmSlug): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(LAST_REALM_STORAGE_KEY, slug)
  } catch {
    // ignore
  }
}

/**
 * Build realm-scoped profile URL.
 * Use for all profile links so they point to /:realm/profile/:id.
 */
export function getProfilePath(realmSlug: RealmSlug | null, userId: string): string {
  const realm = realmSlug ?? DEFAULT_REALM_SLUG
  return `/${realm}/profile/${userId}`
}

/**
 * Normalize pathname for community route lookups.
 * Strips /:realm prefix only when the first segment is a valid realm slug,
 * so /it/community/settings → /community/settings; /other/community is unchanged.
 */
export function normalizeCommunityPathname(pathname: string): string {
  const match = pathname.match(/^\/([^/]+)\/community(\/.*)?$/)
  if (match && isValidRealmSlug(match[1])) return '/community' + (match[2] ?? '')
  return pathname
}
