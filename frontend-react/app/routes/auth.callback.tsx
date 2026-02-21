import { lazy, Suspense } from 'react'
const AuthCallbackPage = lazy(() => import('@/pages/AuthCallbackPage'))
export default function AuthCallback() {
  return <Suspense fallback={null}><AuthCallbackPage /></Suspense>
}
