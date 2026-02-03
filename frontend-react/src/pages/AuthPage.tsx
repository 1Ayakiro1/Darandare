import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { logger } from '@/lib/logger'
import { signInWithOAuth } from '@/api/auth'
import { cn } from '@/lib/utils'

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
)

export default function AuthPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const redirectTarget = useMemo(() => searchParams.get('redirect') || '/forum', [searchParams])

  useEffect(() => {
    const errorParam = searchParams.get('error')
    if (errorParam) {
      try {
        setErrorMessage(decodeURIComponent(errorParam))
      } catch {
        setErrorMessage(errorParam)
      }
    } else {
      setErrorMessage(null)
    }
  }, [searchParams])

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(redirectTarget, { replace: true })
    }
  }, [isAuthenticated, user, navigate, redirectTarget])

  const handleGoogleLogin = async () => {
    if (isLoading) return
    setIsLoading(true)
    setErrorMessage(null)

    try {
      logger.debug('💾 Saving auth_redirect to sessionStorage:', redirectTarget)
      sessionStorage.setItem('auth_redirect', redirectTarget)

      const result = await signInWithOAuth('google')

      if (!result.success) {
        setErrorMessage(result.message || t('auth.signInError'))
        setIsLoading(false)
      }
    } catch (error: unknown) {
      logger.error('Failed to start OAuth:', error)
      setErrorMessage(error instanceof Error ? error.message : t('auth.signInError'))
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Minimal top bar */}
      <header className="fixed top-0 left-0 right-0 z-50 flex h-14 items-center justify-between px-4 sm:px-6 border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="gap-2 -ml-2 min-h-[44px] min-w-[44px] sm:min-w-0"
          aria-label={t('common.back')}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">{t('common.back')}</span>
        </Button>
        <ThemeToggle />
      </header>

      {/* Centered content */}
      <main className="flex-1 flex items-center justify-center px-4 pt-14 pb-8">
        <motion.div
          className="w-full max-w-[360px]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.25, 0.4, 0.25, 1] }}
        >
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {t('auth.minimalTitle')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground">
            {t('auth.minimalSubtitle')}
          </p>

          <div className="mt-8 space-y-4">
            {errorMessage && (
              <div
                className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                role="alert"
              >
                {errorMessage}
              </div>
            )}

            <Button
              onClick={handleGoogleLogin}
              disabled={isLoading}
              size="lg"
              className={cn(
                'w-full h-12 sm:h-14 gap-3 text-base font-medium',
                'bg-[#fff] text-[#1f1f1f] hover:bg-[#f5f5f5] border border-[#dadce0]',
                'dark:bg-[#1f1f1f] dark:text-[#fff] dark:hover:bg-[#2d2d2d] dark:border-[#3c4043]',
                'min-h-[44px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              )}
              aria-label={t('auth.continueWithGoogle')}
              aria-busy={isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden />
              ) : (
                <GoogleIcon />
              )}
              <span>{isLoading ? t('auth.signingIn') : t('auth.continueWithGoogle')}</span>
            </Button>
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            {t('auth.termsAndPrivacyPrefix')}{' '}
            <Link
              to="/legal/terms"
              className="text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
            >
              {t('auth.termsOfService')}
            </Link>
            {' '}{t('common.and')}{' '}
            <Link
              to="/legal/privacy"
              className="text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
            >
              {t('auth.privacyPolicy')}
            </Link>
            .
          </p>
        </motion.div>
      </main>
    </div>
  )
}
