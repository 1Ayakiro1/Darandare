import { Navigate, useParams } from 'react-router'
export default function SettingsSectionRedirect() {
  const { section } = useParams<{ section: string }>()
  return <Navigate to={section ? `/community/settings/${section}` : '/community/settings'} replace />
}
