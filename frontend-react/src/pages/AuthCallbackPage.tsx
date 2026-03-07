import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { CircleNotch, WarningCircle } from '@phosphor-icons/react'
import { getCurrentUser } from '@/api/auth'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { toast } from 'sonner'
import { useTranslation } from '@/hooks/useTranslation'
import { logger } from '@/lib/logger'

export default function AuthCallbackPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const setUser = useAuthStore((state) => state.setUser)
  const { t } = useTranslation()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const successHandledRef = useRef(false)

  useEffect(() => {
    const handleCallback = async () => {
      try {
        logger.debug('🔍 AuthCallbackPage: Processing Supabase OAuth callback')
        
        const hashParams = new URLSearchParams(window.location.hash.substring(1))
        const searchParams = new URLSearchParams(location.search)

        const errorParam = hashParams.get('error') || searchParams.get('error')
        const errorDescription = hashParams.get('error_description') || searchParams.get('error_description')
        
        if (errorParam) {
          logger.error('❌ OAuth error:', errorParam, errorDescription)
          setErrorMessage(errorDescription || errorParam || 'Ошибка авторизации')
          setTimeout(() => navigate('/auth', { replace: true }), 3000)
          return
        }

        // Токены могут быть в hash (Supabase) или в query (deep link на некоторых ОС не передаёт hash)
        const accessToken = hashParams.get('access_token') || searchParams.get('access_token')
        const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token')
        if (accessToken) {
          const { error: setError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || '',
          })
          if (setError) {
            logger.error('❌ setSession from callback URL failed:', setError)
            setErrorMessage(setError.message || 'Ошибка установки сессии')
            setTimeout(() => navigate('/auth', { replace: true }), 3000)
            return
          }
        }

        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          logger.error('❌ Failed to get session:', sessionError)
          setErrorMessage('Не удалось получить сессию. Повторите попытку.')
          setTimeout(() => navigate('/auth', { replace: true }), 3000)
          return
        }

        if (!session) {
          logger.warn('⚠️ No session found after OAuth callback')
          setErrorMessage('Сессия не найдена. Повторите попытку.')
          setTimeout(() => navigate('/auth', { replace: true }), 3000)
          return
        }

        logger.debug('✅ Supabase session created:', { userId: session.user.id })

        // Получаем данные пользователя
        let user = null
        let retries = 3
        
        while (!user && retries > 0) {
          try {
            user = await getCurrentUser()
            if (user) {
              logger.debug('👤 User loaded:', user)
              break
            }
          } catch (error: any) {
            logger.warn(`⚠️ Failed to get user data (${retries} retries left):`, error.message)
            if (retries > 1) {
              await new Promise(resolve => setTimeout(resolve, 500))
            }
          }
          retries--
        }
        
        if (!user) {
          logger.error('❌ Failed to get user data after OAuth')
          setErrorMessage('Не удалось загрузить данные пользователя. Повторите попытку.')
          setTimeout(() => navigate('/auth', { replace: true }), 3000)
          return
        }

        setUser(user)

        // Показываем тост и редирект только один раз (защита от Strict Mode и повторного запуска эффекта из‑за смены deps)
        if (successHandledRef.current) return
        successHandledRef.current = true
        toast.success(t('auth.signedInSuccess'))

        // Очищаем hash из URL
        window.history.replaceState({}, document.title, window.location.pathname)

        // Небольшая задержка перед редиректом, чтобы тост успел отрисоваться
        await new Promise((r) => setTimeout(r, 150))

        // Если профиль не подтвержден (profiles.confirmed = false), отправляем на онбординг
        const isConfirmed = user.confirmed === true

        if (!isConfirmed) {
          logger.debug('➡️ Redirecting to onboarding because profile.confirmed is false')
          navigate('/onboarding', { replace: true })
          return
        }

        // Перенаправляем на сохраненный URL или на главную
        const savedRedirect = sessionStorage.getItem('auth_redirect')
        logger.debug('🔍 Checking auth_redirect from sessionStorage:', savedRedirect)
        
        const redirect = savedRedirect || '/community'
        logger.debug('🚀 Navigating to:', redirect)
        sessionStorage.removeItem('auth_redirect')
        navigate(redirect, { replace: true })
      } catch (error: any) {
        logger.error('❌ Failed to process OAuth callback:', error)
        setErrorMessage('Не удалось завершить авторизацию. Повторите попытку.')
        setTimeout(() => navigate('/auth', { replace: true }), 3000)
      }
    }

    handleCallback()
  }, [location.search, location.hash, navigate, setUser, t])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        {errorMessage ? (
          <>
            <div className="flex items-center gap-2 text-destructive">
              <WarningCircle size={40} />
              <h2 className="text-xl font-semibold">Ошибка авторизации</h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-sm">{errorMessage}</p>
            <p className="text-xs text-muted-foreground">Перенаправляем на страницу входа…</p>
          </>
        ) : (
          <>
            <CircleNotch size={40} className="animate-spin text-primary" />
            <h2 className="text-xl font-semibold">Завершаем вход…</h2>
            <p className="text-sm text-muted-foreground">Получаем данные вашего профиля</p>
          </>
        )}
      </div>
    </div>
  )
}
