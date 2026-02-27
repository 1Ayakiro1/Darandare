import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { motion } from 'motion/react'
import { Loader2 } from 'lucide-react'
import type { TurnstileInstance } from '@marsidev/react-turnstile'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

import { useAppShell } from '@/components/app-shell'
import { AccountSheet } from '@/components/AccountSheet'
import { SplittingText } from '@/components/SplittingText'
import { DotGrid } from '@/components/DotGrid'
import { TurnstileWidget } from '@/components/TurnstileWidget'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { toast } from 'sonner'
import { logger } from '@/lib/logger'
import { isTurnstileEnabled } from '@/lib/turnstile'
import { signInWithOAuth, type OAuthProvider } from '@/api/auth'
import { cn } from '@/lib/utils'

const WELCOME_VARIANT_COUNT = 30
const AUTH_LAST_WELCOME_KEY = 'aetheris-auth-last-welcome'

function pickWelcomeIndex(): number {
  if (typeof window === 'undefined') return 0
  let last: number | null = null
  try {
    const raw = sessionStorage.getItem(AUTH_LAST_WELCOME_KEY)
    if (raw !== null) last = parseInt(raw, 10)
  } catch {
    /* ignore */
  }
  const exclude = last !== null && last >= 0 && last < WELCOME_VARIANT_COUNT ? last : -1
  const indices = Array.from({ length: WELCOME_VARIANT_COUNT }, (_, i) => i).filter((i) => i !== exclude)
  const idx = indices[Math.floor(Math.random() * indices.length)]
  try {
    sessionStorage.setItem(AUTH_LAST_WELCOME_KEY, String(idx))
  } catch {
    /* ignore */
  }
  return idx
}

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
  <svg className="h-5 w-5 shrink-0 scale-110" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
  </svg>
)

const providers: Array<{ id: OAuthProvider; labelKey: string; icon: React.FC; className: string; disabled?: boolean }> = [
  { id: 'google', labelKey: 'auth.continueWithGoogle', icon: GoogleIcon, className: 'bg-white text-[#1f1f1f] hover:bg-gray-50 border border-[#dadce0] dark:bg-white dark:text-[#1f1f1f] dark:hover:bg-gray-100 dark:border-gray-200' },
  { id: 'github', labelKey: 'auth.continueWithGitHub', icon: GitHubIcon, className: 'bg-[#24292e] text-white hover:bg-[#2f363d] border border-[#24292e] dark:bg-[#24292e] dark:text-white dark:hover:bg-[#2f363d] dark:border-[#24292e]' },
  { id: 'apple', labelKey: 'auth.continueWithApple', icon: AppleIcon, className: 'bg-black text-white hover:bg-neutral-900 border border-black dark:bg-white dark:text-black dark:hover:bg-neutral-100 dark:border-white', disabled: true },
  { id: 'discord', labelKey: 'auth.continueWithDiscord', icon: DiscordIcon, className: 'bg-[#5865F2] text-white hover:bg-[#4752c4] border border-[#5865F2] dark:bg-[#5865F2] dark:text-white dark:hover:bg-[#4752c4] dark:border-[#5865F2]' },
]

export default function AuthPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation()
  const { insideAppShell } = useAppShell()
  const isMobile = useMediaQuery('(max-width: 1023px)')
  const isLg = useMediaQuery('(min-width: 1024px)')
  const is2xl = useMediaQuery('(min-width: 1400px)')
  const isSingleColumnLayout = isLg && !is2xl
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const [loadingProvider, setLoadingProvider] = useState<OAuthProvider | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const OAUTH_LOADING_SAFETY_MS = 20000
  const [panelGifError, setPanelGifError] = useState(false)
  const [welcomeIndex] = useState(pickWelcomeIndex)
  // Validate redirect: must start with / and not contain // (open redirect protection)
  const redirectTarget = useMemo(() => {
    const raw = searchParams.get('redirect') || '/community'
    if (typeof raw !== 'string' || !raw.startsWith('/') || raw.includes('//')) return '/community'
    return raw
  }, [searchParams])

  // Turnstile CAPTCHA
  const turnstileRef = useRef<TurnstileInstance>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const pendingProviderRef = useRef<OAuthProvider | null>(null)
  const [waitingForCaptcha, setWaitingForCaptcha] = useState<OAuthProvider | null>(null)

  // Страховочный таймаут: если спиннер OAuth висит дольше 20s (например в Tauri openUrl не сработал), сбрасываем
  useEffect(() => {
    if (!loadingProvider) return
    const t = setTimeout(() => {
      setLoadingProvider(null)
      setErrorMessage(t('auth.signInError'))
      turnstileRef.current?.reset()
      setCaptchaToken(null)
    }, OAUTH_LOADING_SAFETY_MS)
    return () => clearTimeout(t)
  }, [loadingProvider, t])

  useEffect(() => {
    const err = searchParams.get('error')
    if (err) {
      try {
        setErrorMessage(decodeURIComponent(err))
      } catch {
        setErrorMessage(err)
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

  // Lock scroll on mobile auth page (prevents pull-to-refresh and overscroll)
  useEffect(() => {
    if (!mounted || !isMobile) return
    const html = document.documentElement
    const body = document.body
    const prevHtmlOverflow = html.style.overflow
    const prevBodyOverflow = body.style.overflow
    const prevOverscroll = body.style.overscrollBehavior
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    body.style.overscrollBehavior = 'none'
    return () => {
      html.style.overflow = prevHtmlOverflow
      body.style.overflow = prevBodyOverflow
      body.style.overscrollBehavior = prevOverscroll
    }
  }, [mounted, isMobile])

  const proceedWithOAuth = useCallback(async (provider: OAuthProvider, token?: string) => {
    try {
      sessionStorage.setItem('auth_redirect', redirectTarget) // redirectTarget already validated above
      const result = await signInWithOAuth(provider, token)
      if (!result.success) {
        setErrorMessage(result.message || t('auth.signInError'))
        setLoadingProvider(null)
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      } else {
        // Успешно: провайдер открыт в системном браузере (Tauri) или новой вкладке (веб)
        turnstileRef.current?.reset()
        setCaptchaToken(null)
        // Спиннер сбрасываем с задержкой: при редиректе в этом окне страница уйдёт, при открытии в новом окне — спиннер виден до перехода
        const delay = result.openedExternally ? 3000 : 1500
        setTimeout(() => setLoadingProvider(null), delay)

        if (result.openedExternally) {
          toast.info(t('auth.oauthOpenedExternally'), {
            description: t('auth.completeAuthInBrowser'),
          })
        }
      }
    } catch (e) {
      logger.error(`OAuth ${provider}:`, e)
      setErrorMessage(e instanceof Error ? e.message : t('auth.signInError'))
      setLoadingProvider(null)
      turnstileRef.current?.reset()
      setCaptchaToken(null)
    }
  }, [redirectTarget, t])

  const handleCaptchaSuccess = useCallback((token: string) => {
    setCaptchaToken(token)
    setWaitingForCaptcha(null)
    // Если кнопка OAuth была нажата и ждала капчу — запускаем редирект (включаем спиннер)
    if (pendingProviderRef.current) {
      const provider = pendingProviderRef.current
      pendingProviderRef.current = null
      setLoadingProvider(provider)
      void proceedWithOAuth(provider, token)
    }
  }, [proceedWithOAuth])

  const handleCaptchaError = useCallback(() => {
    setCaptchaToken(null)
    setErrorMessage(t('auth.captchaError'))
    setLoadingProvider(null)
    setWaitingForCaptcha(null)
    pendingProviderRef.current = null
  }, [t])

  const handleOAuthLogin = useCallback(async (provider: OAuthProvider) => {
    if (loadingProvider) return
    if (provider === 'apple') return
    setErrorMessage(null)

    // Капча отключена (VITE_TURNSTILE_ENABLED=false) — сразу запускаем OAuth
    if (!isTurnstileEnabled()) {
      setLoadingProvider(provider)
      void proceedWithOAuth(provider)
      return
    }

    // Если уже есть токен капчи — сразу запускаем OAuth (спиннер только здесь)
    if (captchaToken) {
      setLoadingProvider(provider)
      void proceedWithOAuth(provider, captchaToken)
      return
    }

    // Нет токена — ждём прохождение Turnstile; спиннер не включаем, иначе висит бесконечно
    pendingProviderRef.current = provider
    setWaitingForCaptcha(provider)
  }, [loadingProvider, captchaToken, proceedWithOAuth])

  const authForm = (
    <>
      <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        {!is2xl ? t(`auth.welcomeVariants.${welcomeIndex}.title`) : t('auth.minimalTitle')}
      </h2>
      {errorMessage && (
        <div className="rounded-[var(--radius-md)] border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {errorMessage}
        </div>
      )}
      <div className="space-y-2.5 sm:space-y-3">
        {providers.map(({ id, labelKey, icon: Icon, className, disabled: providerDisabled }) => (
          <div key={id} className={cn(providerDisabled && 'group relative')}>
            <Button
              onClick={() => !providerDisabled && handleOAuthLogin(id)}
              disabled={!!loadingProvider || !!providerDisabled}
              size="lg"
              className={cn(
                'h-11 w-full gap-3 text-sm font-medium min-h-[44px] sm:h-12 sm:text-base justify-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 relative overflow-visible',
                className,
                providerDisabled && '[&:disabled]:!opacity-100 [&:disabled]:!cursor-not-allowed'
              )}
              aria-label={t(labelKey)}
              aria-busy={loadingProvider === id}
              aria-disabled={providerDisabled}
            >
              <span
                className={cn(
                  'flex flex-1 min-w-0 items-center gap-3',
                  providerDisabled && 'pr-14 transition-opacity duration-200 ease-out group-hover:opacity-0 group-hover:pr-0'
                )}
              >
                {loadingProvider === id ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                    <Icon />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-left">{loadingProvider === id ? t('auth.signingIn') : t(labelKey)}</span>
              </span>
              {providerDisabled && (
                <span
                  className={cn(
                    'absolute right-1.5 top-1.5 bottom-1.5 z-10 flex items-center justify-center',
                    'rounded-[var(--radius-md)] px-2.5 py-1',
                    'bg-white text-black dark:bg-black dark:text-white',
                    'text-xs font-medium tracking-wide',
                    'transition-all duration-300 ease-out',
                    'group-hover:inset-0 group-hover:right-0 group-hover:top-0 group-hover:bottom-0 group-hover:w-full group-hover:px-0'
                  )}
                >
                  {t('auth.soon')}
                </span>
              )}
            </Button>
          </div>
        ))}
      </div>
      <div className="space-y-2 sm:space-y-2.5">
        {isTurnstileEnabled() && waitingForCaptcha && (
          <p className="text-center text-sm text-muted-foreground" role="status">
            {t('auth.completeCheckBelow')}
          </p>
        )}
        {isTurnstileEnabled() && (
          <TurnstileWidget
            ref={turnstileRef}
            onSuccess={handleCaptchaSuccess}
            onError={handleCaptchaError}
            onExpire={() => setCaptchaToken(null)}
            className="flex justify-center"
          />
        )}
        <p className="text-center text-[11px] leading-relaxed text-muted-foreground sm:text-xs pt-0.5">
          {t('auth.termsAndPrivacyPrefix')}{' '}
          <Link to="/legal/terms" className="text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
            {t('auth.termsOfService')}
          </Link>
          {' '}
          {t('common.and')}{' '}
          <Link to="/legal/privacy" className="text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
            {t('auth.privacyPolicy')}
          </Link>
          .
        </p>
      </div>
    </>
  )

  return (
    <div
      className={cn(
        'flex flex-col bg-background',
        insideAppShell
          ? // Внутри AppShell: на мобиле занимаем всю высоту скролл-области без собственного скролла
            (isMobile ? 'w-full h-full min-h-0 overflow-hidden' : 'w-full min-h-[calc(100vh-3.5rem)]')
          : // Вне AppShell: старое поведение (оверлей на всю высоту экрана)
            'min-h-screen max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:overflow-hidden max-lg:min-h-[100dvh]'
      )}
    >
      <main
        id="main"
        className={cn(
          // На мобиле внутри AppShell убираем вертикальные паддинги, чтобы паттерн занимал всю высоту,
          // а форма центрировалась относительно видимой области.
          'flex flex-1 flex-col min-h-0 px-4 sm:px-6 sm:py-5 lg:py-6',
          insideAppShell ? 'w-full' : 'container',
          !insideAppShell &&
            'max-lg:overflow-y-hidden max-lg:pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] sm:max-lg:pb-[calc(4rem+env(safe-area-inset-bottom,0px))]',
          insideAppShell && isMobile && 'py-0 pb-0 overflow-hidden'
        )}
      >
        <div className="relative flex flex-1 flex-col min-h-0 min-w-0 lg:grid lg:grid-cols-1 lg:gap-6 lg:content-center lg:min-h-0 2xl:grid-cols-2 2xl:content-stretch 2xl:min-h-0">
          {/* Паттерн: компенсируем padding main со всех сторон (сверху/снизу/слева/справа), чтобы точек не было пустых полос; 2xl — только в границах сетки */}
          <div
            className="pointer-events-none absolute z-0 overflow-hidden rounded-[var(--radius-lg)] -left-4 -top-4 w-[calc(100%+2rem)] h-[calc(100%+2rem)] sm:-left-6 sm:-top-5 sm:w-[calc(100%+3rem)] sm:h-[calc(100%+2.5rem)] lg:-left-6 lg:-top-6 lg:w-[calc(100%+3rem)] lg:h-[calc(100%+3rem)] 2xl:inset-0 2xl:w-full 2xl:h-full"
            aria-hidden
          >
            <DotGrid className="absolute inset-0" strong />
          </div>
          <aside className="pointer-events-none absolute inset-0 z-[1] hidden overflow-hidden rounded-[var(--radius-lg)] border border-border/50 bg-muted/30 2xl:block" aria-hidden>
            {!panelGifError && (
              <img src="/auth-panel.gif" alt="" className="absolute inset-0 z-[1] h-full w-full object-cover" onError={() => setPanelGifError(true)} />
            )}
            <div className="absolute inset-0 z-[2] bg-gradient-to-t from-background/80 via-background/20 to-transparent pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 z-[3] w-1/2 backdrop-blur-sm bg-background/10 pointer-events-none" />
          </aside>
          {/* В одноколоночном режиме (lg, не 2xl) блок скрыт: заголовок приветствия показывается в форме, подзаголовок не выводим */}
          <div
            className={cn(
              'relative z-10 hidden flex-col justify-end p-6 sm:p-8 xl:p-12 lg:flex lg:order-2 lg:items-center lg:justify-center lg:text-center 2xl:order-1 2xl:items-stretch 2xl:justify-end 2xl:text-left',
              isSingleColumnLayout && 'lg:hidden'
            )}
          >
            <motion.div className="max-w-md space-y-4 w-full" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: [0.25, 0.4, 0.25, 1] }}>
              <SplittingText as="h2" split="words" staggerDelay={0.06} delayUntilInView={false} className="text-3xl font-bold tracking-tight text-foreground xl:text-4xl">
                {t(`auth.welcomeVariants.${welcomeIndex}.title`)}
              </SplittingText>
              <SplittingText as="p" split="words" staggerDelay={0.04} delayUntilInView={false} className="text-base leading-relaxed text-muted-foreground xl:text-lg">
                {t(`auth.welcomeVariants.${welcomeIndex}.subtitle`)}
              </SplittingText>
            </motion.div>
          </div>
          <div className="relative z-10 flex min-h-0 min-w-0 w-full flex-1 items-center justify-center px-6 sm:px-8 xl:px-12 lg:flex lg:justify-center pointer-events-auto isolate lg:order-1 2xl:order-2 2xl:grid 2xl:place-items-center">
            <motion.div
              className="mx-auto w-full min-w-0 max-w-[360px] px-0 space-y-4 sm:space-y-5"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
            >
              {authForm}
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  )
}
