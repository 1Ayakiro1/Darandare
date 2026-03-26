import { Navigate, useLocation } from 'react-router'
import { useAuthStore } from '@/stores/authStore'
import { useAdminRole } from '@/hooks/useAdminRole'

/**
 * Wraps routes that require admin/moderator access.
 * Uses useAdminRole hook for consistent role checking across the app.
 * Redirects unauthenticated users to /auth, non-admins to /.
 */
export function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const location = useLocation()
  const { isModerator } = useAdminRole()

  if (!isAuthenticated) {
    const search = new URLSearchParams({ redirect: location.pathname + location.search })
    return <Navigate to={`/auth?${search.toString()}`} replace state={{ from: location }} />
  }

  if (!isModerator) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
