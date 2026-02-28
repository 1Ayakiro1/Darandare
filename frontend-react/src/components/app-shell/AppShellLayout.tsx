/**
 * App Shell layout: left sidebar cluster (desktop + mobile Discord-style), TopBar, main content.
 * Mobile: rail + second panel shown first; tapping a link hides them and shows content + TopBar with Back.
 */
import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useRealmId } from '@/hooks/useRealm'
import { useGamificationStore } from '@/stores/gamificationStore'
import { cn } from '@/lib/utils'
import { AppShellProvider, useAppShell } from './AppShellContext'
import { getShellRouteProps } from './shellRouteProps'
import { AppShellLeftCluster } from './AppShellLeftCluster'
import { AppShellTopBar } from './AppShellTopBar'
import { AppShellFAB } from './AppShellFAB'
import { AppShellRightPanel } from './AppShellRightPanel'
import { AppShellRightPanelSheet } from './AppShellRightPanelSheet'
import { TABLET_BREAKPOINT } from '@/lib/constants'
import { isPhaseAtLeast, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE, isRightPanelInFlow } from './layoutPhaseConfig'

function AppShellLayoutInner() {
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)
  const { mobileNavOpen, rightPanelOpen, rightPanelContent, setRightPanelOpen, layoutPhase } = useAppShell()
  const location = useLocation()
  const shellRoute = getShellRouteProps(location.pathname, location.search ?? '')
  const realmId = useRealmId()
  const setCurrentRealmId = useGamificationStore((s) => s.setCurrentRealmId)
  const prevPhaseRef = useRef(layoutPhase)
  const hasRightPanelContent = rightPanelContent != null

  // Gamification sync is per-realm (user_gamification PK: user_id, realm_id); set current realm when in realm route.
  useEffect(() => {
    setCurrentRealmId(realmId ?? null)
  }, [realmId, setCurrentRealmId])

  // Phase-based right panel state: only force-open on desktopXl/desktopXxl. On desktopSm/desktopMd/desktopLg
  // the panel is toggleable and must stay closed by default (user opens via TopBar); no auto-open on navigation.
  useEffect(() => {
    if (!hasRightPanelContent) return
    if (isPhaseAtLeast(layoutPhase, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE)) {
      setRightPanelOpen(true)
      prevPhaseRef.current = layoutPhase
      return
    }
    const phaseChanged = prevPhaseRef.current !== layoutPhase
    const wasAlwaysOpen = isPhaseAtLeast(prevPhaseRef.current, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE)
    if (phaseChanged) {
      prevPhaseRef.current = layoutPhase
      if (wasAlwaysOpen) setRightPanelOpen(false)
    }
  }, [hasRightPanelContent, layoutPhase, setRightPanelOpen])

  const showContentColumn = true
  const hasContent = rightPanelContent != null
  const showRightPanel = isRightPanelInFlow(layoutPhase, hasContent, rightPanelOpen)

  return (
    <div className="flex min-h-0 flex-1 w-full flex-row overflow-hidden bg-background">
      <AppShellLeftCluster {...shellRoute} />

      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          !showContentColumn && 'hidden'
        )}
      >
        <AppShellTopBar isMobile={isMobile} showContentColumn={showContentColumn} {...shellRoute} />

        <div
          id="app-shell-scroll"
          data-app-shell-scroll
          className={cn(
            'relative flex-1 min-h-0 overflow-auto',
            isMobile && location.pathname === '/auth' && 'overflow-hidden'
          )}
          tabIndex={-1}
        >
          {shellRoute.isAdmin ? (
            <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6">
              <Outlet />
            </div>
          ) : (
            <Outlet />
          )}
          <AppShellFAB {...shellRoute} />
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
