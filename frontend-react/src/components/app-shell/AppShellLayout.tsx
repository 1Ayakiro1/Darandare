/**
 * App Shell layout: left sidebar cluster (desktop + mobile Discord-style), TopBar, main content.
 * Mobile: rail + second panel shown first; tapping a link hides them and shows content + TopBar with Back.
 */
import { Outlet, useLocation } from 'react-router'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/utils'
import { AppShellProvider, useAppShell } from './AppShellContext'
import { AppShellLeftCluster } from './AppShellLeftCluster'
import { AppShellTopBar } from './AppShellTopBar'
import { AppShellFAB } from './AppShellFAB'
import { TABLET_BREAKPOINT } from '@/lib/constants'

function AppShellLayoutInner() {
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)
  const { mobileNavOpen } = useAppShell()
  const location = useLocation()
  const isAdminContext = location.pathname.startsWith('/admin')

  const showContentColumn = !isMobile || !mobileNavOpen

  return (
    <div className="flex min-h-0 flex-1 w-full flex-row overflow-hidden bg-background">
      <AppShellLeftCluster />

      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          !showContentColumn && 'hidden'
        )}
      >
        <AppShellTopBar isMobile={isMobile} showContentColumn={showContentColumn} />

        <div
          id="app-shell-scroll"
          data-app-shell-scroll
          className="relative flex-1 overflow-auto"
          tabIndex={-1}
        >
          {isAdminContext ? (
            <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6">
              <Outlet />
            </div>
          ) : (
            <Outlet />
          )}
          <AppShellFAB />
        </div>
      </div>
    </div>
  )
}

export function AppShellLayout() {
  return (
    <AppShellProvider>
      <AppShellLayoutInner />
    </AppShellProvider>
  )
}
