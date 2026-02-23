/**
 * Top bar for App Shell: hamburger (mobile), page title or admin breadcrumbs, and optional right-side actions.
 * Search, Discover, notifications and account live in the left rail / second panel.
 */
import { useLocation, Link, useNavigate } from 'react-router'
import { Menu, ArrowLeft } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { useAppShell } from './AppShellContext'
import { getTitleKeyForPath, getAdminBreadcrumbs, getSettingsBreadcrumbs } from './constants'

interface AppShellTopBarProps {
  /** Callback when hamburger is clicked (mobile: open drawer) */
  onMenuClick?: () => void
  /** Whether we're on mobile (show hamburger) */
  isMobile?: boolean
  /** Whether the nav drawer is open (for aria-expanded) */
  isDrawerOpen?: boolean
}

const SETTINGS_BASE = '/community/settings'

export function AppShellTopBar({ onMenuClick, isMobile, isDrawerOpen }: AppShellTopBarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const { pageTitle, leftActions, rightActions } = useAppShell()

  const pathname = location.pathname
  const isAdmin = pathname.startsWith('/admin')
  const isSettings = pathname.startsWith('/community/settings')
  const isSettingsSubsection = isSettings && pathname !== SETTINGS_BASE && pathname !== `${SETTINGS_BASE}/`
  const adminCrumbs = isAdmin ? getAdminBreadcrumbs(pathname) : []
  const settingsCrumbs = isSettings ? getSettingsBreadcrumbs(pathname) : []

  const titleKey = pageTitle !== null ? null : getTitleKeyForPath(pathname)
  const title = pageTitle ?? (titleKey ? t(titleKey) : '')

  const showAdminBreadcrumbs = isAdmin && adminCrumbs.length > 0
  const showSettingsBreadcrumbs = isSettings && settingsCrumbs.length > 0

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/50 bg-background px-4 sm:px-6">
      {isMobile && isSettingsSubsection && (
        <Button
          variant="ghost"
          size="icon"
          className="h-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md active:scale-[0.98] active:opacity-90"
          onClick={() => navigate(SETTINGS_BASE)}
          aria-label={t('common.back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
      )}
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

      {leftActions && (
        <div className="flex shrink-0 items-center">{leftActions}</div>
      )}

      <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
        {showAdminBreadcrumbs ? (
          <Breadcrumb className="min-w-0 flex-1" id="app-shell-page-title" aria-label={t('admin.title')}>
            <BreadcrumbList className="text-base sm:text-lg font-semibold">
              {adminCrumbs.map((crumb, i) => (
                <span key={crumb.path} className="contents">
                  {i > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem>
                    {i < adminCrumbs.length - 1 ? (
                      <BreadcrumbLink asChild>
                        <Link to={crumb.path}>{t(crumb.labelKey)}</Link>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage className="font-semibold text-foreground">
                        {pageTitle !== null ? pageTitle : t(crumb.labelKey)}
                      </BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </span>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        ) : showSettingsBreadcrumbs ? (
          <Breadcrumb className="min-w-0 flex-1" id="app-shell-page-title" aria-label={t('settings.title')}>
            <BreadcrumbList className="text-base sm:text-lg font-semibold">
              {settingsCrumbs.map((crumb, i) => (
                <span key={crumb.path} className="contents">
                  {i > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem>
                    {i < settingsCrumbs.length - 1 ? (
                      <BreadcrumbLink asChild>
                        <Link to={crumb.path}>{t(crumb.labelKey)}</Link>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage className="font-semibold text-foreground">
                        {pageTitle !== null ? pageTitle : t(crumb.labelKey)}
                      </BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </span>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        ) : (
          <h1
            className="min-w-0 flex-1 truncate text-base font-semibold text-foreground sm:text-lg"
            id="app-shell-page-title"
          >
            {title}
          </h1>
        )}

        {rightActions && (
          <div className="flex shrink-0 items-center gap-1.5">
            {rightActions}
          </div>
        )}
      </div>
    </header>
  )
}
