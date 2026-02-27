/**
 * Top bar for App Shell: on mobile shows Back (by history); page title or breadcrumbs; optional actions.
 * Back button goes back in history; when no history, fallback to /community.
 */
import { useLocation, useNavigate, Link } from 'react-router'
import { CaretLeft, SidebarSimple } from '@phosphor-icons/react'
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
import { normalizeCommunityPathname } from '@/lib/realms'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useAppShell } from './AppShellContext'
import { getTitleKeyForPath, getAdminBreadcrumbs, getSettingsBreadcrumbs } from './constants'
import { isPhaseAtLeast, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE } from './layoutPhaseConfig'

interface AppShellTopBarProps {
  /** Whether we're on mobile (show Back to go back in history) */
  isMobile?: boolean
  /** On mobile: true when content column is visible (TopBar is only rendered then) */
  showContentColumn?: boolean
}

export function AppShellTopBar({ isMobile, showContentColumn }: AppShellTopBarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const {
    pageTitle,
    customTitle,
    leftActions,
    rightActions,
    rightPanelContent,
    rightPanelOpen,
    setRightPanelOpen,
    layoutPhase,
  } = useAppShell()

  const isAdmin = location.pathname.startsWith('/admin')
  const normalPath = normalizeCommunityPathname(location.pathname)
  const isSettings = normalPath.startsWith('/community/settings')
  const adminCrumbs = isAdmin ? getAdminBreadcrumbs(location.pathname) : []
  const settingsCrumbs = isSettings ? getSettingsBreadcrumbs(location.pathname) : []

  const titleKey = pageTitle !== null ? null : getTitleKeyForPath(location.pathname)
  const title = pageTitle ?? (titleKey ? t(titleKey) : '')

  const showAdminBreadcrumbs = isAdmin && adminCrumbs.length > 0
  const showSettingsBreadcrumbs = isSettings && settingsCrumbs.length > 0
  const isCommunityRoot = normalPath === '/community' || normalPath === '/community/'

  const isRightPanelAlwaysOpen = isPhaseAtLeast(layoutPhase, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE)
  const showRightPanelToggle = rightPanelContent != null && !isRightPanelAlwaysOpen

  const toCommunityFullPath = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/50 bg-background px-4 sm:px-6">
      {isMobile && showContentColumn && !leftActions && !isCommunityRoot && (
        <Button
          variant="ghost"
          size="icon"
          className="h-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md active:scale-[0.98] active:opacity-90"
          onClick={() => {
            if (window.history.length > 1) {
              navigate(-1)
            } else {
              navigate(communityBase)
            }
          }}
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
                        <Link to={toCommunityFullPath(crumb.path)}>{t(crumb.labelKey)}</Link>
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

        <div className="flex shrink-0 items-center gap-1.5">
          {showRightPanelToggle && (
            <button
              type="button"
              onClick={() => setRightPanelOpen(!rightPanelOpen)}
              className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label={rightPanelOpen ? t('appShell.rightPanel.toggleClose') : t('appShell.rightPanel.toggleOpen')}
              title={rightPanelOpen ? t('appShell.rightPanel.toggleClose') : t('appShell.rightPanel.toggleOpen')}
            >
              <SidebarSimple className="h-5 w-5 shrink-0" aria-hidden />
            </button>
          )}
          {rightActions}
        </div>
      </div>
    </header>
  )
}
