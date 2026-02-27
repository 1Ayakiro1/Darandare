import { Navigate, useParams } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

export default function DiscussionByIdLegacy() {
  const params = useParams()
  const id = params.id
  const realm = getLastRealmSlug() ?? DEFAULT_REALM_SLUG

  if (!id) {
    return <Navigate to={`/${realm}/community/discussions`} replace />
  }

  return <Navigate to={`/${realm}/community/discussions/${id}`} replace />
}
