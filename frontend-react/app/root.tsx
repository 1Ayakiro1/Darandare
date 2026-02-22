import '@/index.css'
import type { ReactNode } from 'react'
import { Suspense, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Outlet, useLocation, Scripts, ScrollRestoration, Links } from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { HelmetProvider } from 'react-helmet-async'
import { queryClient } from '@/lib/queryClient'
import { Toaster } from '@/components/ui/toaster'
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

/** Shell shown by server / before hydration so server HTML matches client and no hydration mismatch. */
export function HydrateFallback() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <div className="flex min-h-screen flex-col">
          <PreloaderDismiss />
          <SkipLink />
          <main className="flex min-h-0 flex-1 flex-col">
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

/** SPA layout in browser only (server has no document). Ensures we never render full <html>/<head> on client — avoids hydration mismatch when dev/Tauri load SSR HTML then our entry does createRoot. */
const isSpaLayout = typeof document !== 'undefined'

function useCanPortal() {
  if (typeof document === 'undefined') return { head: false, body: false }
  const head = document.head
  const body = document.body
  return {
    head: !!(head && typeof head.isConnected === 'boolean' && head.isConnected),
    body: !!(body && typeof body.isConnected === 'boolean' && body.isConnected),
  }
}

/** RR7-style: full document for SSR (hydrateRoot). For SPA we only render content and portal Links/Scripts into head/body. */
export function Layout({ children }: { children: ReactNode }) {
  const canPortal = useCanPortal()
  if (isSpaLayout) {
    return (
      <>
        {canPortal.head ? createPortal(<Links />, document.head!) : null}
        {children}
        <ScrollRestoration />
        {canPortal.body ? createPortal(<Scripts />, document.body!) : null}
      </>
    )
  }
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
        <Links />
      </head>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: `if(location.hostname==='localhost'&&location.port==='5173'&&'serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(s){s.unregister()})})}`,
          }}
        />
        <div id="root">
          {children}
        </div>
        <ScrollRestoration />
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
  if (!isLanding) return null
  return (
    <>
      <SiteFooter />
      <BottomBar />
    </>
  )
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
  useSessionGuard()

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
        <div className="flex min-h-screen flex-col">
          <PreloaderDismiss />
          <TauriDeepLinkHandler />
          <NotificationRealtimeProvider />
          <PwaPrefetch />
          <SkipLink />
          <HotkeysListener />
          <SearchCommandPalette />
          <main className="flex min-h-0 flex-1 flex-col">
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
