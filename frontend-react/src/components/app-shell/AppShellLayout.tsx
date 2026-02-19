/**
 * App Shell layout: left sidebar cluster (desktop), TopBar, main content, mobile Drawer.
 * Left block is one module (AppShellLeftCluster): rail + resizable panel + footer bar.
 */
import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Drawer } from '@/components/ui/drawer'
import { AppShellProvider } from './AppShellContext'
import { AppShellLeftCluster } from './AppShellLeftCluster'
import { AppShellNav } from './AppShellNav'
import { AppShellTopBar } from './AppShellTopBar'
import { AppShellFAB } from './AppShellFAB'

const MOBILE_BREAKPOINT = '(max-width: 1023px)'

function AppShellLayoutInner() {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const isAdminContext = location.pathname.startsWith('/admin')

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
          className="relative flex-1 overflow-auto"
          role="main"
          tabIndex={-1}
        >
          {isAdminContext ? (
            <div className="w-full max-w-[1600px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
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
