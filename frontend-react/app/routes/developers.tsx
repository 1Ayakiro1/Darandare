import { Navigate } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

/** Redirect /developers to current realm community. */
export default function DevelopersRedirect() {
  const slug = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  return <Navigate to={`/${slug}/community`} replace />
}
