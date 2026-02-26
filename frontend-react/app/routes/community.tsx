import { Navigate } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

/** Redirect /community to last selected realm or default (it). */
export default function CommunityRedirect() {
  const slug = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  return <Navigate to={`/${slug}/community`} replace />
}
