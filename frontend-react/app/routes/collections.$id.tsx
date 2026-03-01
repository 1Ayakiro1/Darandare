import { Navigate, useParams } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

/** Redirect /collections/:id to /:realm/community/collections/:id */
export default function CollectionByIdRedirect() {
  const { id } = useParams<{ id: string }>()
  const realm = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  if (!id) return <Navigate to={`/${realm}/community`} replace />
  return <Navigate to={`/${realm}/community/collections/${id}`} replace />
}
