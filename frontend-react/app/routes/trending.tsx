import { Navigate } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

/** Redirect /trending to realm-scoped trending (e.g. /it/community/articles/trending). */
export default function TrendingRedirect() {
  const slug = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  return <Navigate to={`/${slug}/community/articles/trending`} replace />
}
