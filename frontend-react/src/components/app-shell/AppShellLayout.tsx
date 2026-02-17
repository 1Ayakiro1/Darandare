/**
 * App Shell layout for Community: left rail (desktop), TopBar, scrollable Outlet, mobile Drawer.
 * Does not use container; full viewport width.
 */
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Drawer } from '@/components/ui/drawer'
import { AppShellProvider, useAppShell } from './AppShellContext'
import { AppShellNav } from './AppShellNav'
import { AppShellSecondPanel } from './AppShellSecondPanel'
import { AppShellTopBar } from './AppShellTopBar'
import { AppShellFAB } from './AppShellFAB'
import { cn } from '@/lib/utils'

const MOBILE_BREAKPOINT = '(max-width: 1023px)'

function AppShellLayoutInner() {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const closeDrawer = () => setDrawerOpen(false)

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Left rail: narrow Slack-style (desktop lg+), always 72px */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-r border-border/50 bg-surface-subtle/50 lg:flex',
          'h-screen w-[72px]'
        )}
        aria-label="Community navigation"
      >
        <AppShellNav variant="rail" />
      </aside>

      {/* Second panel: contextual sub-nav (desktop lg+), Slack-style width */}
      <aside
        className={cn(
          'hidden h-screen w-[240px] shrink-0 flex-col overflow-y-auto border-r border-border/50 bg-surface-subtle/50 lg:flex'
        )}
      >
        <AppShellSecondPanel />
      </aside>

      {/* Content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <AppShellTopBar
          onMenuClick={() => setDrawerOpen(true)}
          isMobile={isMobile}
          isDrawerOpen={drawerOpen}
        />

        <div id="main" className="flex-1 overflow-auto relative" role="main" tabIndex={-1}>
          <Outlet />
          <AppShellFAB />
        </div>
      </div>

      {/* Mobile drawer: same nav as rail; closes on navigate */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} direction="left" dismissible>
        <Drawer.Content
          id="app-shell-drawer"
          className="!left-0 !top-0 !bottom-0 !right-auto !h-full !max-h-none !w-[280px] !max-w-[85vw] !rounded-r-[var(--radius-lg)] !rounded-t-none border-r border-border/50"
          showHandle={false}
        >
          <div className="flex h-full flex-col pt-6">
            <AppShellNav variant="drawer" onNavigate={closeDrawer} />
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
