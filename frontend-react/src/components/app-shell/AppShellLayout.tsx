/**
 * App Shell layout: left sidebar cluster (desktop + mobile Discord-style), TopBar, main content.
 * Mobile: rail + second panel shown first; tapping a link hides them and shows content + TopBar with Back.
 */
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/utils'
import { AppShellProvider, useAppShell } from './AppShellContext'
import { AppShellLeftCluster } from './AppShellLeftCluster'
import { AppShellTopBar } from './AppShellTopBar'
import { AppShellFAB } from './AppShellFAB'
import { AppShellRightPanel } from './AppShellRightPanel'
import { AppShellRightPanelSheet } from './AppShellRightPanelSheet'
import { TABLET_BREAKPOINT, RIGHT_PANEL_AUTO_OPEN_MAX_WIDTH } from '@/lib/constants'

function AppShellLayoutInner() {
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)
  const isViewportUpTo1024 = useMediaQuery(RIGHT_PANEL_AUTO_OPEN_MAX_WIDTH)
  const isViewportAbove1024 = !isViewportUpTo1024
  const { mobileNavOpen, rightPanelOpen, rightPanelContent, setRightPanelOpen } = useAppShell()
  const location = useLocation()
  const isAdminContext = location.pathname.startsWith('/admin')

  // По умолчанию: ширина > 1024 — панель открыта, ширина ≤ 1024 — закрыта.
  useEffect(() => {
    if (rightPanelContent == null) return
    if (isViewportAbove1024) {
      setRightPanelOpen(true)
    } else {
      setRightPanelOpen(false)
    }
  }, [rightPanelContent, isViewportUpTo1024, isViewportAbove1024, setRightPanelOpen])

  const showContentColumn = true
  const showRightPanel = rightPanelOpen && rightPanelContent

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
          className={cn(
            'relative flex-1 min-h-0 overflow-auto',
            isMobile && location.pathname === '/auth' && 'overflow-hidden'
          )}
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

      {showRightPanel && !isMobile && <AppShellRightPanel />}

      {isMobile && rightPanelContent != null && (
        <AppShellRightPanelSheet open={rightPanelOpen} onOpenChange={setRightPanelOpen} />
      )}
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
