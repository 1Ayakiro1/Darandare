import { lazy, Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'

const AuthPage = lazy(() => import('@/pages/AuthPage'))

export default function AuthRoute() {
  const location = useLocation()
  const isChildRoute =
    location.pathname === '/auth/callback' || location.pathname === '/auth/desktop-callback'

  if (isChildRoute) {
    return <Outlet />
  }

  return (
    <Suspense fallback={null}>
      <AuthPage />
    </Suspense>
  )
}
