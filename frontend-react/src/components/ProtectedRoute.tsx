import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

/**
 * Wraps routes that require authentication. Redirects to /auth with return URL.
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const location = useLocation()

  if (!isAuthenticated) {
    const search = new URLSearchParams({ redirect: location.pathname + location.search })
    return <Navigate to={`/auth?${search.toString()}`} replace state={{ from: location }} />
  }

  return <>{children}</>
}
