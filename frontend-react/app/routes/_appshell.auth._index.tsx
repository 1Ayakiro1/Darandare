import { lazy, Suspense } from 'react'

const AuthPage = lazy(() => import('@/pages/AuthPage'))

export default function AuthIndex() {
  return (
    <Suspense fallback={null}>
      <AuthPage />
    </Suspense>
  )
}
