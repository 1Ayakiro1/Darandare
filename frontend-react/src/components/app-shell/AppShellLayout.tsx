/**
 * App Shell layout: left sidebar cluster (desktop), TopBar, main content, mobile Drawer.
 * Left block is one module (AppShellLeftCluster): rail + resizable panel + footer bar.
 */
import { useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Drawer } from '@/components/ui/drawer'
import { useBottomBarStore } from '@/stores/bottomBarStore'
import { cn } from '@/lib/utils'
import { TABLET_BREAKPOINT } from '@/lib/constants'
import { AppShellProvider } from './AppShellContext'
import { AppShellLeftCluster } from './AppShellLeftCluster'
import { AppShellNav } from './AppShellNav'
import { AppShellTopBar } from './AppShellTopBar'
import { AppShellFAB } from './AppShellFAB'

function AppShellLayoutInner() {
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const isAdminContext = location.pathname.startsWith('/admin')
  const bottomBarEnabled = useBottomBarStore((s) => s.enabled)
  const isLanding = location.pathname === '/' || location.pathname === ''
  const bottomBarVisible = isMobile && !isLanding && bottomBarEnabled

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppShellLeftCluster />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppShellTopBar
          onMenuClick={() => setDrawerOpen(true)}
          isMobile={isMobile}
          isDrawerOpen={drawerOpen}
        />

        <div
          id="main"
          data-app-shell-scroll
          className={cn(
            'relative flex-1 overflow-auto',
            bottomBarVisible && 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]'
          )}
          role="main"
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

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        direction="left"
        dismissible
      >
        <Drawer.Content
          id="app-shell-drawer"
          className="!left-0 !top-0 !bottom-0 !right-auto !h-full !max-h-none !w-[280px] !max-w-[85vw] !rounded-r-[var(--radius-lg)] !rounded-t-none border-r border-border/50"
          showHandle={false}
        >
          <div className="flex h-full flex-col pt-6">
            <AppShellNav variant="drawer" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </Drawer.Content>
      </Drawer>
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
