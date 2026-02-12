import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { getRoleByUuid } from '@/config/admins'

// Roles that can access the admin panel (matches Edge Function MOD_ROLES)
const ALLOWED_ROLES = ['owner', 'main_admin', 'admin', 'super_admin', 'moderator']

/**
 * Wraps routes that require admin/moderator access.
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

  // Check DB role or UUID-based override from config/admins.ts
  const hasAllowedRole = ALLOWED_ROLES.includes(user.role)
  const overrideRole = getRoleByUuid(user.uuid)
  const hasOverride = overrideRole ? ALLOWED_ROLES.includes(overrideRole) : false

  if (!hasAllowedRole && !hasOverride) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
