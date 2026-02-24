/**
 * Top bar for App Shell: on mobile shows Back (open rail + second panel); page title or breadcrumbs; optional actions.
 */
import { useLocation, Link } from 'react-router'
import { CaretLeft } from '@phosphor-icons/react'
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
  /** Whether we're on mobile (show Back to open nav) */
  isMobile?: boolean
  /** On mobile: true when content column is visible (TopBar is only rendered then) */
  showContentColumn?: boolean
}

export function AppShellTopBar({ isMobile, showContentColumn }: AppShellTopBarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const { pageTitle, customTitle, leftActions, rightActions, setMobileNavOpen } = useAppShell()

  const isAdmin = location.pathname.startsWith('/admin')
  const isSettings = location.pathname.startsWith('/community/settings')
  const adminCrumbs = isAdmin ? getAdminBreadcrumbs(location.pathname) : []
  const settingsCrumbs = isSettings ? getSettingsBreadcrumbs(location.pathname) : []

  const titleKey = pageTitle !== null ? null : getTitleKeyForPath(location.pathname)
  const title = pageTitle ?? (titleKey ? t(titleKey) : '')

  const showAdminBreadcrumbs = isAdmin && adminCrumbs.length > 0
  const showSettingsBreadcrumbs = isSettings && settingsCrumbs.length > 0

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/50 bg-background px-4 sm:px-6">
      {isMobile && showContentColumn && (
        <Button
          variant="ghost"
          size="icon"
          className="h-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md active:scale-[0.98] active:opacity-90"
          onClick={() => setMobileNavOpen(true)}
          aria-label={t('common.back')}
        >
          <CaretLeft size={24} weight="bold" className="shrink-0" aria-hidden />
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
        ) : customTitle ? (
          <div className="min-w-0 flex-1 flex flex-col justify-center py-1" id="app-shell-page-title">
            {customTitle}
          </div>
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
