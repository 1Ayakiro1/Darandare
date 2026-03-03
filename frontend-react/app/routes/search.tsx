import { Navigate } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

export default function SearchRedirect() {
  const realm = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  return <Navigate to={`/${realm}/community/search`} replace />
}
