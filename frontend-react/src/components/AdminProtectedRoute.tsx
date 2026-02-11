import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { getRoleByUuid } from '@/config/admins'

const ADMIN_ROLES = ['admin', 'super_admin']
const ADMIN_OVERRIDE_ROLES = ['owner', 'main_admin', 'admin', 'super_admin']

/**
 * Wraps routes that require admin access.
 * Checks user.role from DB + getRoleByUuid fallback from config/admins.ts.
 * Redirects unauthenticated users to /auth, non-admins to /.
 */
export function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (!isAuthenticated || !user) {
    const search = new URLSearchParams({ redirect: location.pathname + location.search })
    return <Navigate to={`/auth?${search.toString()}`} replace state={{ from: location }} />
  }

  // Check DB role
  const hasAdminRole = ADMIN_ROLES.includes(user.role)

  // Check UUID-based override from config/admins.ts
  const overrideRole = getRoleByUuid(user.uuid)
  const hasOverrideAdmin = overrideRole ? ADMIN_OVERRIDE_ROLES.includes(overrideRole) : false

  if (!hasAdminRole && !hasOverrideAdmin) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
