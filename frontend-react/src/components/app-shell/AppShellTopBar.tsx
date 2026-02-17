/**
 * Top bar for App Shell: search stub, page title, Discover, profile, hamburger (mobile).
 */
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search, Menu, Compass } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAppShell } from './AppShellContext'
import { getTitleKeyForPath } from './constants'
import { DiscoverSheet } from '@/components/community/DiscoverSheet'
import { AccountSheet } from '@/components/AccountSheet'

interface AppShellTopBarProps {
  /** Callback when hamburger is clicked (mobile: open drawer) */
  onMenuClick?: () => void
  /** Whether we're on mobile (show hamburger) */
  isMobile?: boolean
  /** Whether the nav drawer is open (for aria-expanded) */
  isDrawerOpen?: boolean
}

export function AppShellTopBar({ onMenuClick, isMobile, isDrawerOpen }: AppShellTopBarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const { pageTitle, sidebarBlocks, discoverOpen, setDiscoverOpen } = useAppShell()

  const titleKey = pageTitle !== null ? null : getTitleKeyForPath(location.pathname)
  const title = pageTitle ?? (titleKey ? t(titleKey) : '')

  const searchPlaceholder = t('appShell.searchPlaceholder')

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/50 bg-background px-3 sm:px-4">
        {isMobile && (
          <Button
            variant="ghost"
            size="icon"
            className="h-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md active:scale-[0.98] active:opacity-90"
            onClick={onMenuClick}
            aria-label={t('appShell.openNav')}
            aria-expanded={isDrawerOpen}
            aria-controls="app-shell-drawer"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            className={cn(
              'hidden min-w-0 shrink-0 rounded-md px-2 py-1.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground active:scale-[0.98] active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:flex sm:max-w-[200px]'
            )}
            aria-label={searchPlaceholder}
          >
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate">{searchPlaceholder}</span>
          </button>
          <h1 className="truncate text-base font-semibold text-foreground sm:text-lg" id="app-shell-page-title">
            {title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {sidebarBlocks != null && (
            <Button
              variant="ghost"
              size="icon"
              className="h-10 min-h-[44px] min-w-[44px] rounded-md active:scale-[0.98] active:opacity-90"
              onClick={() => setDiscoverOpen(true)}
              aria-label={t('community.discover')}
            >
              <Compass className="h-5 w-5" />
            </Button>
          )}
          <AccountSheet />
        </div>
      </header>

      <DiscoverSheet open={discoverOpen} onOpenChange={setDiscoverOpen}>
        {sidebarBlocks}
      </DiscoverSheet>
    </>
  )
}
