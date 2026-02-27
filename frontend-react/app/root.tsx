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
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/stores/authStore'
import { useTauriDeepLink } from '@/hooks/useTauriDeepLink'
import { useThemeStore } from '@/stores/themeStore'
import { useI18nStore } from '@/stores/i18nStore'
import { useViewModeStore } from '@/stores/viewModeStore'
import { GamificationActivityTracker } from '@/components/GamificationActivityTracker'
import { HotkeysListener } from '@/components/HotkeysListener'
import { SearchCommandPalette } from '@/components/SearchCommandPalette'
import { SkipLink } from '@/components/SkipLink'
import { PreloaderDismiss } from '@/components/PreloaderDismiss'
import { PwaPrefetch } from '@/components/PwaPrefetch'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useTranslation } from '@/hooks/useTranslation'

/** Shell shown by server / before hydration so server HTML matches client and no hydration mismatch. */
export function HydrateFallback() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <div className="flex h-screen-dynamic min-h-0 flex-col overflow-hidden">
          <PreloaderDismiss />
          <SkipLink />
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
            <div className="flex min-h-[60vh] w-full flex-1 items-center justify-center">
              <div className="flex min-h-[60vh] w-full flex-1 flex-col items-center justify-center gap-4">
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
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
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/svg+xml" href="/aetheris_logo.svg" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#f2f2f2" suppressHydrationWarning />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Aetheris" />
        <title>Aetheris</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <style dangerouslySetInnerHTML={{ __html: PRELOADER_STYLES }} />
        <Links />
      </head>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: `if(location.hostname==='localhost'&&location.port==='5173'&&'serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(s){s.unregister()})})}`,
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
  const isLanding = location.pathname === '/' || location.pathname === ''
  if (isLanding) {
    return <SiteFooter />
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

  useEffect(() => {
    initializeTheme()
  }, [initializeTheme])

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
        >
          <PreloaderDismiss />
          <TauriDeepLinkHandler />
          <NotificationRealtimeProvider />
          <PwaPrefetch />
          <SkipLink />
          <HotkeysListener />
          <SearchCommandPalette />
          <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
            {isNavigating && (
              <div
                className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/80 backdrop-blur-[2px]"
                aria-live="polite"
                aria-busy="true"
              >
                <div
                  className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent"
                  aria-hidden
                />
                <p className="mt-4 text-sm font-medium text-muted-foreground">{t('article.loading')}</p>
              </div>
            )}
            <Suspense
              fallback={
                <div className="flex min-h-[60vh] w-full flex-1 items-center justify-center">
                  <div className="flex min-h-[60vh] w-full flex-1 flex-col items-center justify-center gap-4">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              }
            >
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </Suspense>
          </main>
          <GamificationActivityTracker />
          <ConditionalFooter />
          <Toaster />
          <ReloadPrompt />
        </div>
      </QueryClientProvider>
    </HelmetProvider>
  )
}
