import { Navigate } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

/** Redirect /collections to /:realm/community/collections */
export default function CollectionsIndexRedirect() {
  const realm = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  return <Navigate to={`/${realm}/community/collections`} replace />
}
