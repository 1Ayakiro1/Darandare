import { useEffect, useRef } from 'react'
import { Outlet, useParams, useNavigate, useLocation } from 'react-router'
import { isValidRealmSlug } from '@/lib/realms'
import { AppShellLayout } from '@/components/app-shell'

export default function RealmLayout() {
  const { realm } = useParams<{ realm: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const hasRedirectedRef = useRef(false)

  useEffect(() => {
    if (!realm || !isValidRealmSlug(realm)) {
      if (location.pathname === '/realm-picker') return
      if (hasRedirectedRef.current) return
      hasRedirectedRef.current = true
      navigate('/realm-picker', { replace: true })
    } else {
      hasRedirectedRef.current = false
    }
  }, [realm, location.pathname, navigate])

  if (!realm || !isValidRealmSlug(realm)) {
    return null
  }

  return (
    <AppShellLayout>
      <Outlet />
    </AppShellLayout>
  )
}
