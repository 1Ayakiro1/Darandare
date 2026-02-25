import { lazy, Suspense } from 'react'
import { Loader2 } from 'lucide-react'

const AuthCallbackPage = lazy(() => import('@/pages/AuthCallbackPage'))

function AuthCallbackFallback() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
        <h2 className="text-xl font-semibold">Завершаем вход…</h2>
        <p className="text-sm text-muted-foreground">Получаем данные вашего профиля</p>
      </div>
    </div>
  )
}

export default function AuthCallback() {
  return (
    <Suspense fallback={<AuthCallbackFallback />}>
      <AuthCallbackPage />
    </Suspense>
  )
}
