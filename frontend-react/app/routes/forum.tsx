import { Navigate } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

export default function ForumRedirect() {
  const slug = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  return <Navigate to={`/${slug}/community/articles`} replace />
}
