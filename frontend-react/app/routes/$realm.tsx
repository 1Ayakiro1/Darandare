import { useEffect } from 'react'
import { Outlet, useParams, useNavigate } from 'react-router'
import { isValidRealmSlug } from '@/lib/realms'
import { AppShellLayout } from '@/components/app-shell'

export default function RealmLayout() {
  const { realm } = useParams<{ realm: string }>()
  const navigate = useNavigate()

  useEffect(() => {
    if (!realm || !isValidRealmSlug(realm)) {
      navigate('/realm-picker', { replace: true })
    }
  }, [realm, navigate])

  if (!realm || !isValidRealmSlug(realm)) {
    return null
  }

  return (
    <AppShellLayout>
      <Outlet />
    </AppShellLayout>
  )
}
