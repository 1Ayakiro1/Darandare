/**
 * Top bar for App Shell: Back (semantic parent), page title or breadcrumbs, optional actions.
 * Back is shown only on "detail" pages (article, post, discussion, etc.) and navigates to the
 * parent section (e.g. article → articles list), not browser history.
 */
import { memo, Fragment } from 'react'
import { useNavigate, Link } from 'react-router'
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
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useAppShell } from './AppShellContext'
import { getTitleKeyForPath, getAdminBreadcrumbs, getSettingsBreadcrumbs } from './constants'
import { isPhaseAtLeast, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE } from './layoutPhaseConfig'
import { getBackTarget, type ShellRouteProps } from './shellRouteProps'

interface AppShellTopBarProps extends ShellRouteProps {
  /** Whether we're on mobile (show Back to go back in history) */
  isMobile?: boolean
  /** On mobile: true when content column is visible (TopBar is only rendered then) */
  showContentColumn?: boolean
}

function AppShellTopBarInner({
  pathname,
  pathnameNormalized,
  search: _search,
  section: _section,
  isAdmin,
  isSettingsPage: isSettings,
  isMobile,
  showContentColumn,
}: AppShellTopBarProps) {
  const { t } = useTranslation()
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

  const adminCrumbs = isAdmin ? getAdminBreadcrumbs(pathname) : []
  const settingsCrumbs = isSettings ? getSettingsBreadcrumbs(pathname) : []

  const titleKey = pageTitle !== null ? null : getTitleKeyForPath(pathname)
  const title = pageTitle ?? (titleKey ? t(titleKey) : '')

  const showAdminBreadcrumbs = isAdmin && adminCrumbs.length > 0
  const showSettingsBreadcrumbs = isSettings && settingsCrumbs.length > 0

  const backTarget = !isAdmin ? getBackTarget(pathnameNormalized) : null
  const showBack = !leftActions && backTarget != null && (isMobile ? showContentColumn : true)
  const toCommunityFullPath = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p

  const isRightPanelAlwaysOpen = isPhaseAtLeast(layoutPhase, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE)
  const showRightPanelToggle = rightPanelContent != null && !isRightPanelAlwaysOpen

  return (
    <header className="relative z-10 flex h-14 shrink-0 items-center gap-2 border-b border-border/50 bg-background px-4 sm:px-6">
      {showBack && (
        <Button
          variant="ghost"
          size="icon"
          className="h-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md active:scale-[0.98] active:opacity-90"
          onClick={() => navigate(toCommunityFullPath(backTarget!))}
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
          <Breadcrumb className="min-w-0 flex-1 overflow-hidden" id="app-shell-page-title" aria-label={t('admin.title')}>
            <BreadcrumbList className="min-w-0 flex-nowrap overflow-hidden text-base sm:text-lg font-semibold">
              {adminCrumbs.map((crumb, i) => (
                <Fragment key={crumb.path}>
                  {i > 0 && <BreadcrumbSeparator>/</BreadcrumbSeparator>}
                  <BreadcrumbItem className={i === adminCrumbs.length - 1 ? 'min-w-0 shrink' : 'shrink-0'}>
                    {i < adminCrumbs.length - 1 ? (
                      <BreadcrumbLink asChild>
                        <Link to={crumb.path} className="truncate">
                          {t(crumb.labelKey)}
                        </Link>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage className="truncate font-semibold text-foreground">
                        {pageTitle !== null ? pageTitle : t(crumb.labelKey)}
                      </BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        ) : showSettingsBreadcrumbs ? (
          <Breadcrumb className="min-w-0 flex-1 overflow-hidden" id="app-shell-page-title" aria-label={t('settings.title')}>
            <BreadcrumbList className="min-w-0 flex-nowrap overflow-hidden text-base sm:text-lg font-semibold">
              {settingsCrumbs.map((crumb, i) => (
                <Fragment key={crumb.path}>
                  {i > 0 && <BreadcrumbSeparator>/</BreadcrumbSeparator>}
                  <BreadcrumbItem className={i === settingsCrumbs.length - 1 ? 'min-w-0 shrink' : 'shrink-0'}>
                    {i < settingsCrumbs.length - 1 ? (
                      <BreadcrumbLink asChild>
                        <Link to={toCommunityFullPath(crumb.path)} className="truncate">
                          {t(crumb.labelKey)}
                        </Link>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage className="truncate font-semibold text-foreground">
                        {pageTitle !== null ? pageTitle : t(crumb.labelKey)}
                      </BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </Fragment>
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
          {rightActions}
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
        </div>
      </div>
    </header>
  )
}

export const AppShellTopBar = memo(AppShellTopBarInner)
