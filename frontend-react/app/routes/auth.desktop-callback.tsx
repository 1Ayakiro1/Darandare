import { lazy, Suspense } from 'react'
const DesktopCallbackPage = lazy(() => import('@/pages/DesktopCallbackPage'))
export default function AuthDesktopCallback() {
  return <Suspense fallback={null}><DesktopCallbackPage /></Suspense>
}
