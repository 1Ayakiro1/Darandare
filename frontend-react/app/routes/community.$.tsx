import { Navigate, useParams } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'

/** Redirect /community/* to /:realm/community/* (last or default realm). */
export default function CommunitySplatRedirect() {
  const realm = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  const splat = useParams()['*'] ?? ''
  const path = splat ? `/${realm}/community/${splat}` : `/${realm}/community`
  return <Navigate to={path} replace />
}
