import type { LoaderFunctionArgs } from 'react-router'
import { Navigate, useParams } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

/** Ensures dataStrategy returns a result for this route (redirect-only). */
export async function clientLoader(_args: LoaderFunctionArgs) {
  return null
}

/**
 * Redirect legacy /profile/:id to realm-scoped /:realm/profile/:id.
 */
export default function ProfileByIdRedirect() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const realm = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  if (!id) return null
  return <Navigate to={`/${realm}/profile/${id}`} replace />
}
