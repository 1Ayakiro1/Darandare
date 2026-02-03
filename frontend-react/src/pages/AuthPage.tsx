import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/ThemeToggle'
import { SplittingText } from '@/components/SplittingText'
import { DotGrid } from '@/components/DotGrid'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { logger } from '@/lib/logger'
import { signInWithOAuth, type OAuthProvider } from '@/api/auth'
import { cn } from '@/lib/utils'

const GoogleIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
)

const GitHubIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
  </svg>
)

const DiscordIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
)

const AppleIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
  </svg>
)

const providers: Array<{
  id: OAuthProvider
  labelKey: string
  icon: React.FC
  className: string
}> = [
  {
    id: 'google',
    labelKey: 'auth.continueWithGoogle',
    icon: GoogleIcon,
    className: 'bg-white text-[#1f1f1f] hover:bg-gray-50 border border-[#dadce0] dark:bg-white dark:text-[#1f1f1f] dark:hover:bg-gray-100 dark:border-gray-200',
  },
  {
    id: 'github',
    labelKey: 'auth.continueWithGitHub',
    icon: GitHubIcon,
    className: 'bg-[#24292e] text-white hover:bg-[#2f363d] border border-[#24292e] dark:bg-[#24292e] dark:text-white dark:hover:bg-[#2f363d] dark:border-[#24292e]',
  },
  {
    id: 'apple',
    labelKey: 'auth.continueWithApple',
    icon: AppleIcon,
    className: 'bg-black text-white hover:bg-neutral-900 border border-black dark:bg-white dark:text-black dark:hover:bg-neutral-100 dark:border-white',
  },
  {
    id: 'discord',
    labelKey: 'auth.continueWithDiscord',
    icon: DiscordIcon,
    className: 'bg-[#5865F2] text-white hover:bg-[#4752c4] border border-[#5865F2] dark:bg-[#5865F2] dark:text-white dark:hover:bg-[#4752c4] dark:border-[#5865F2]',
  },
]

export default function AuthPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const [loadingProvider, setLoadingProvider] = useState<OAuthProvider | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [panelGifError, setPanelGifError] = useState(false)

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

  const handleOAuthLogin = async (provider: OAuthProvider) => {
    if (loadingProvider) return
    setLoadingProvider(provider)
    setErrorMessage(null)

    try {
      logger.debug('💾 Saving auth_redirect to sessionStorage:', redirectTarget)
      sessionStorage.setItem('auth_redirect', redirectTarget)

      const result = await signInWithOAuth(provider)

      if (!result.success) {
        setErrorMessage(result.message || t('auth.signInError'))
        setLoadingProvider(null)
      }
    } catch (error: unknown) {
      logger.error(`Failed to start OAuth with ${provider}:`, error)
      setErrorMessage(error instanceof Error ? error.message : t('auth.signInError'))
      setLoadingProvider(null)
    }
  }

  return (
    <div
      className={cn(
        'bg-background',
        'min-h-screen lg:min-h-screen',
        'max-lg:h-screen max-lg:flex max-lg:flex-col max-lg:overflow-hidden'
      )}
    >
      {/* Header — как в Settings */}
      <header className="sticky top-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="h-5 hidden sm:block" />
            <div className="min-w-0">
              <h1 className="text-base font-semibold truncate text-foreground">
                {t('auth.pageTitle')}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        id="main"
        className={cn(
          'flex flex-col lg:flex-row flex-1 min-h-0',
          'min-h-[calc(100vh-3.5rem)] sm:min-h-[calc(100vh-4rem)]',
          'p-4 sm:p-5 lg:pl-6 lg:pt-6 lg:pb-6 lg:pr-0 gap-4 lg:gap-6'
        )}
      >
        {/* Left panel — GIF + branding (desktop) */}
        <aside
          className={cn(
            'hidden lg:flex lg:w-1/2 flex-col shrink-0',
            'bg-muted/20 border border-border/40 rounded-2xl overflow-hidden'
          )}
          aria-hidden
        >
          <div className="relative flex-1 min-h-[200px] flex flex-col justify-end">
            {/* Dot grid — CSS-only фон */}
            <DotGrid className="z-0" />
            {/* GIF — если есть в public/auth-panel.gif */}
            {!panelGifError && (
              <img
                src="/auth-panel.gif"
                alt=""
                className="absolute inset-0 w-full h-full object-cover z-[1]"
                onError={() => setPanelGifError(true)}
              />
            )}
            {/* Overlay для читаемости текста */}
            <div
              className={cn(
                'absolute inset-0 z-[2] bg-gradient-to-t from-background/95 via-background/40 to-transparent',
                'pointer-events-none'
              )}
            />
            <motion.div
              className="relative z-10 max-w-md px-8 xl:px-12 pb-8 xl:pb-10 space-y-4"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: [0.25, 0.4, 0.25, 1] }}
            >
              <SplittingText
                as="h2"
                split="words"
                staggerDelay={0.06}
                delayUntilInView={false}
                className="text-3xl xl:text-4xl font-bold tracking-tight text-foreground"
              >
                {t('auth.panelTitle')}
              </SplittingText>
              <SplittingText
                as="p"
                split="words"
                staggerDelay={0.04}
                delayUntilInView={false}
                className="text-base xl:text-lg text-muted-foreground leading-relaxed"
              >
                {t('auth.panelSubtitle')}
              </SplittingText>
            </motion.div>
          </div>
        </aside>

        {/* Right panel — form */}
        <section
          className={cn(
            'flex-1 flex flex-col justify-center min-h-0 overflow-y-auto',
            'px-0 py-4 sm:py-6 lg:px-8 lg:py-12'
          )}
        >
          <motion.div
            className="mx-auto w-full max-w-[360px] space-y-5 sm:space-y-6"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.25, 0.4, 0.25, 1] }}
          >
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t('auth.minimalTitle')}
            </h2>

            <div className="space-y-3">
              {errorMessage && (
                <div
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  role="alert"
                >
                  {errorMessage}
                </div>
              )}

              {providers.map(({ id, labelKey, icon: Icon, className }) => (
                <Button
                  key={id}
                  onClick={() => handleOAuthLogin(id)}
                  disabled={!!loadingProvider}
                  size="lg"
                  className={cn(
                    'w-full h-11 sm:h-12 gap-3 text-sm sm:text-base font-medium',
                    'min-h-[44px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    className
                  )}
                  aria-label={t(labelKey)}
                  aria-busy={loadingProvider === id}
                >
                  {loadingProvider === id ? (
                    <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden />
                  ) : (
                    <Icon />
                  )}
                  <span>{loadingProvider === id ? t('auth.signingIn') : t(labelKey)}</span>
                </Button>
              ))}
            </div>

            <p className="text-center text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
              {t('auth.termsAndPrivacyPrefix')}{' '}
              <Link
                to="/legal/terms"
                className="text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                {t('auth.termsOfService')}
              </Link>
              {' '}{t('common.and')}{' '}
              <Link
                to="/legal/privacy"
                className="text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                {t('auth.privacyPolicy')}
              </Link>
              .
            </p>
          </motion.div>
        </section>
      </main>
    </div>
  )
}
