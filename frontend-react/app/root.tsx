import '@/index.css'
import type { ReactNode } from 'react'
import { Suspense, useEffect } from 'react'
import { Outlet, useLocation, useNavigation, Scripts, ScrollRestoration, Links } from 'react-router'
import { THEME_SCRIPT, PRELOADER_STYLES } from './critical-head-content'
import { QueryClientProvider } from '@tanstack/react-query'
import { HelmetProvider } from 'react-helmet-async'
import { queryClient } from '@/lib/queryClient'
import { Toaster } from '@/components/ui/sonner'
import { ReloadPrompt } from '@/components/ReloadPrompt'
import { useSessionGuard } from '@/hooks/useSessionGuard'
import { useNotificationRealtime } from '@/hooks/useNotificationRealtime'
import { SiteFooter } from '@/components/SiteFooter'
import { BottomBar } from '@/components/BottomBar'
import { RootLoadingFallback } from '@/components/RootLoadingFallback'
import { useAuthStore } from '@/stores/authStore'
import { useTauriDeepLink } from '@/hooks/useTauriDeepLink'
import { useThemeStore } from '@/stores/themeStore'
import { ThemeSync } from '@/components/ThemeSync'
import { useI18nStore } from '@/stores/i18nStore'
import { useViewModeStore } from '@/stores/viewModeStore'
import { GamificationActivityTracker } from '@/components/GamificationActivityTracker'
import { HotkeysListener } from '@/components/HotkeysListener'
import { SearchCommandPalette } from '@/components/SearchCommandPalette'
import { GearAnimationPortal } from '@/components/app-shell/GearAnimationPortal'
import { SkipLink } from '@/components/SkipLink'
import { PreloaderDismiss } from '@/components/PreloaderDismiss'
import { PwaPrefetch } from '@/components/PwaPrefetch'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useTranslation } from '@/hooks/useTranslation'
import { CookieConsent } from '@/components/CookieConsent'

/** Shell shown by server / before hydration so server HTML matches client and no hydration mismatch. */
export function HydrateFallback() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <div className="flex h-screen-dynamic min-h-0 flex-col overflow-hidden" style={{ background: 'hsl(var(--preloader-bg, 0 0% 8%))' }}>
          <PreloaderDismiss />
          <SkipLink />
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden" style={{ background: 'hsl(var(--preloader-bg, 0 0% 8%))' }}>
            <RootLoadingFallback />
          </main>
          <Toaster />
          <ReloadPrompt />
        </div>
      </QueryClientProvider>
    </HelmetProvider>
  )
}

/** Single document layout for server and client so hydrateRoot(document) matches. */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <meta charSet="utf-8" suppressHydrationWarning />
        <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" suppressHydrationWarning />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/svg+xml" href="/darandare_logo.svg" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#f2f2f2" suppressHydrationWarning />
        <meta name="apple-mobile-web-app-capable" content="yes" suppressHydrationWarning />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" suppressHydrationWarning />
        <meta name="apple-mobile-web-app-title" content="Darandare" suppressHydrationWarning />
        <title>Darandare</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} suppressHydrationWarning />
        <style dangerouslySetInnerHTML={{ __html: PRELOADER_STYLES }} suppressHydrationWarning />
        <Links />
      </head>
      <body suppressHydrationWarning>
        {'\n  '}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(regs){var hasActive=false;for(var i=0;i<regs.length;i++){regs[i].unregister();hasActive=true}if(hasActive&&(location.hostname==='localhost'||location.hostname.startsWith('192.168.'))&&location.port==='5173'){window.location.reload()}})}`,
          }}
        />
        {/* Preloader: must match scripts/preloader-snippet.js for post-build inject */}
        <div id="app-preloader" aria-hidden="false" aria-label="Loading">
          <div className="preloader-logo" />
        </div>
        <div id="root">
          {children}
        </div>
        <ScrollRestoration getKey={(location) => location.pathname} />
        <div suppressHydrationWarning>
          <Scripts />
        </div>
      </body>
    </html>
  )
}

function ConditionalFooter() {
  const location = useLocation()
  const pathname = location.pathname ?? ''
  const isOnboarding = pathname === '/onboarding' || pathname.endsWith('/onboarding')
  if (pathname === '/' || pathname === '') {
    // Лендинг сам рендерит свой футер внутри ForumLandingPage; в root футер не нужен, чтобы избежать мигания.
    return null
  }
  if (isOnboarding) {
    return null
  }
  return <BottomBar />
}

function NotificationRealtimeProvider() {
  useNotificationRealtime()
  return null
}

function TauriDeepLinkHandler() {
  useTauriDeepLink()
  return null
}

export default function Root() {
  const initializeAuth = useAuthStore((s) => s.initialize)
  const initializeTheme = useThemeStore((s) => s.initialize)
  const initializeI18n = useI18nStore((s) => s.initialize)
  const initializeViewMode = useViewModeStore((s) => s.initialize)
  const navigation = useNavigation()
  const { t } = useTranslation()
  const location = useLocation()
  useSessionGuard()
  const isNavigating = navigation.state === 'loading'
  const isLanding = location.pathname === '/' || location.pathname === ''
  const showPreloaderFromLanding = isNavigating && isLanding

  useEffect(() => {
    initializeTheme()
  }, [initializeTheme])

  // При переходе с лендинга показываем прелоадер (тот же экран, что при первой загрузке)
  useEffect(() => {
    const el = document.getElementById('app-preloader')
    if (!el) return

    if (showPreloaderFromLanding) {
      el.removeAttribute('data-hidden')
      el.setAttribute('aria-hidden', 'false')
      el.style.display = ''
      document.documentElement.classList.add('preloader-active')
      return
    }

    el.setAttribute('data-hidden', '')
    el.setAttribute('aria-hidden', 'true')
    document.documentElement.classList.remove('preloader-active')
    const done = () => {
      el.style.display = 'none'
      el.removeEventListener('transitionend', done)
    }
    el.addEventListener('transitionend', done)
    const t = parseFloat(getComputedStyle(el).transitionDuration) * 1000 || 350
    setTimeout(done, t + 50)
  }, [showPreloaderFromLanding])

  useEffect(() => {
    initializeI18n()
  }, [initializeI18n])

  useEffect(() => {
    initializeViewMode()
  }, [initializeViewMode])

  useEffect(() => {
    void initializeAuth()
  }, [initializeAuth])

  // Render same tree as server so hydration matches (no mounted→HydrateFallback).
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <div
          className={
            isLanding
              ? 'flex min-h-0 flex-col overflow-hidden'
              : 'flex h-screen-dynamic min-h-0 flex-col overflow-hidden'
          }
          style={{ background: 'hsl(var(--preloader-bg, 0 0% 8%))' }}
        >
          <ThemeSync />
          <PreloaderDismiss />
          <TauriDeepLinkHandler />
          <NotificationRealtimeProvider />
          <PwaPrefetch />
          <SkipLink />
          <HotkeysListener />
          <SearchCommandPalette />
          <GearAnimationPortal />
          <main id="main" className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden" style={{ background: 'hsl(var(--preloader-bg, 0 0% 8%))' }}>
            {isNavigating && !showPreloaderFromLanding && (
              <div
                className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/80 backdrop-blur-[2px]"
                aria-live="polite"
                aria-busy="true"
              >
                <div
                  className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent"
                  aria-hidden
                />
                <p className="mt-4 text-sm font-medium text-muted-foreground">{t('common.loading')}</p>
              </div>
            )}
            <Suspense fallback={<RootLoadingFallback label={t('common.loading')} />}>
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </Suspense>
          </main>
          <GamificationActivityTracker />
          <ConditionalFooter />
          <CookieConsent />
          <Toaster />
          <ReloadPrompt />
        </div>
      </QueryClientProvider>
    </HelmetProvider>
  )
}
