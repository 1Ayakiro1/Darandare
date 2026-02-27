import { Navigate } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

export default function CreateDiscussionRedirect() {
  const slug = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  return <Navigate to={`/${slug}/community/discussions/create`} replace />
}
