import { Navigate, useParams } from 'react-router'
import { getLastRealmSlug, DEFAULT_REALM_SLUG } from '@/lib/realms'
export default function SettingsSectionRedirect() {
  const { section } = useParams<{ section: string }>()
  const realm = getLastRealmSlug() ?? DEFAULT_REALM_SLUG
  const path = section ? `/${realm}/community/settings/${section}` : `/${realm}/community/settings`
  return <Navigate to={path} replace />
}
