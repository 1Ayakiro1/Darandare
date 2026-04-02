/**
 * Shared nav block for App Shell: logo, Home, Articles, Posts, Discuss, and avatar at bottom.
 * Used in left rail (desktop) and in mobile Drawer; variant controls spacing/size.
 */
import { memo } from 'react'
import { useNavigate } from 'react-router'
import { ShieldCheck, Code, Flask, Palette } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { APP_SHELL_NAV_ITEMS, isMoreSectionPath, getSectionFromPath, getDefaultPathForSection } from './constants'
import type { AppShellSectionId } from './constants'
import { useAppShell } from './AppShellContext'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { AccountSheet } from '@/components/AccountSheet'
import { useAdminRole } from '@/hooks/useAdminRole'
import { useAdminStats } from '@/hooks/useAdminStats'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { REALMS, setLastRealmSlug, isValidRealmSlug, DEFAULT_REALM_SLUG, type RealmSlug } from '@/lib/realms'

export type AppShellNavVariant = 'rail' | 'drawer'

interface AppShellNavProps {
  variant: AppShellNavVariant
  /** Full pathname (with realm) for navigation and realm derivation. */
  pathname: string
  /** Normalized pathname (/community/...) for active-state logic. */
  pathnameNormalized: string
  /** Current section from layout; optional for backward compat. */
  section?: AppShellSectionId
  onNavigate?: () => void
  /** When set (mobile rail): rail item click only selects section and does not navigate; second panel shows sub-items. */
  onRailItemClick?: (path: string, section: AppShellSectionId) => void
  /** Whether to show AccountSheet avatar block at the bottom (rail + drawer). Defaults to true. */
  showAccount?: boolean
  /** Whether to show logo in rail (desktop). Defaults to true. Set false when logo is in cluster top bar. */
  showLogo?: boolean
}

const navLinkClass =
  'flex min-h-[44px] w-full min-w-[44px] items-center justify-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

/** Rail item: icon in square wrapper (hover/active bg) + label below; no scale on button so indicator strip stays static */
const railItemClass =
  'group flex flex-col items-center justify-center gap-1 min-h-[48px] w-12 shrink-0 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

function AppShellNavInner({
  variant,
  pathname,
  pathnameNormalized,
  section: _sectionProp,
  onNavigate,
  onRailItemClick,
  showAccount = true,
  showLogo = true,
}: AppShellNavProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const isDrawer = variant === 'drawer'
  const { isModerator } = useAdminRole()
  const { totalBadge } = useAdminStats()
  const { mobileSelectedSection } = useAppShell()

  const realmFromPath = pathname.startsWith('/') ? pathname.split('/')[1] : undefined
  const currentSlug: RealmSlug | null =
    realmFromPath && isValidRealmSlug(realmFromPath) ? realmFromPath : null

  const handleRealmSelect = (slug: RealmSlug) => {
    if (slug === currentSlug) return
    setLastRealmSlug(slug)
    if (/^\/[^/]+\//.test(pathname)) {
      navigate(pathname.replace(/^\/[^/]+/, `/${slug}`), { replace: true })
    } else {
      navigate(`/${slug}/community`)
    }
    onNavigate?.()
  }

  const toFullPath = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p

  const handleClick = (path: string) => {
    navigate(toFullPath(path))
    onNavigate?.()
  }

  /** On mobile rail: only select section (show second panel); no navigation until user picks from second panel. */
  const handleRailClick = (path: string) => {
    if (onRailItemClick) {
      onRailItemClick(toFullPath(path), getSectionFromPath(path))
    } else {
      handleClick(path)
    }
  }

  /** On mobile rail double-click: navigate to section default page and close drawer. */
  const handleRailDoubleClick = (section: AppShellSectionId) => {
    if (!onRailItemClick) return
    const defaultPath = getDefaultPathForSection(section)
    navigate(toFullPath(defaultPath))
    onNavigate?.()
  }

  const content = (
    <>
      {/* Logo: opens realm switcher dropdown (current realm + others); same look as before */}
      {((isDrawer || showLogo)) && (
        <DropdownMenu>
          <DropdownMenuTrigger
            asChild
            className={cn(
              'flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isDrawer
                ? 'min-h-[44px] min-w-[44px] justify-start rounded-[var(--radius-md)] px-4 py-2.5 text-left hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98]'
                : 'h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-surface-subtle text-primary hover:bg-surface-hover active:scale-[0.98]'
            )}
          >
            <button type="button" aria-label={t('realms.switchRealm')}>
              {isDrawer ? (
                <span className="text-base font-semibold text-foreground">Aetheris</span>
              ) : (() => {
                const slug = currentSlug ?? DEFAULT_REALM_SLUG
                const Icon =
                  slug === 'it'
                    ? Code
                    : slug === 'science'
                      ? Flask
                      : Palette
                return (
                  <span className="flex h-full w-full items-center justify-center">
                    <Icon
                      size={24}
                      weight="regular"
                      className="text-primary"
                      aria-hidden
                    />
                  </span>
                )
              })()}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align={isDrawer ? 'start' : 'center'}
            side={isDrawer ? 'right' : 'bottom'}
            className="min-w-[180px]"
            collisionPadding={16}
          >
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
              {t('realms.current')}: {t(`realms.${currentSlug ?? DEFAULT_REALM_SLUG}`)}
            </div>
            <DropdownMenuSeparator />
            {REALMS.map((r) => (
              <DropdownMenuItem
                key={r.slug}
                onClick={() => handleRealmSelect(r.slug)}
                className={r.slug === currentSlug ? 'bg-muted' : ''}
              >
                {t(`realms.${r.slug}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Nav items: rail = icon + label below (Slack-style), drawer = icon + label beside */}
      {APP_SHELL_NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const sectionForItem = getSectionFromPath(item.path)
        const isActiveByPath =
          item.path === '/for-you'
            ? pathnameNormalized === '/for-you'
            : item.path === '/community/more'
              ? isMoreSectionPath(pathnameNormalized)
              : pathnameNormalized === item.path || pathnameNormalized.startsWith(item.path + '/')
        /** On mobile rail with selection: highlight only the selected section; else use path. */
        const isActive =
          onRailItemClick && mobileSelectedSection != null
            ? mobileSelectedSection === sectionForItem
            : isActiveByPath
        const isDisabled = item.disabled || (item.disabledForNonAdmins && !isModerator)
        
        if (isDrawer) {
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => !isDisabled && handleClick(item.path)}
              disabled={isDisabled}
              className={cn(
                navLinkClass,
                'justify-start px-4',
                isActive && 'bg-surface-subtle',
                isDisabled && 'opacity-50 cursor-not-allowed'
              )}
              aria-current={isActive ? 'page' : undefined}
              aria-label={t(item.labelKey)}
            >
              <Icon
                size={20}
                weight={isActive ? 'fill' : 'regular'}
                className={cn('shrink-0', isActive ? 'text-foreground' : isDisabled ? 'text-muted-foreground/50' : 'text-muted-foreground')}
                aria-hidden
              />
              <span className={cn('text-sm font-medium', isDisabled ? 'text-muted-foreground/50' : 'text-foreground')}>{t(item.labelKey)}</span>
            </button>
          )
        }
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => !isDisabled && handleRailClick(item.path)}
            onDoubleClick={() => !isDisabled && handleRailDoubleClick(sectionForItem)}
            disabled={isDisabled}
            className={cn(railItemClass, isActive && 'relative', isDisabled && 'opacity-50 cursor-not-allowed')}
            aria-current={isActive ? 'page' : undefined}
            aria-label={t(item.labelKey)}
          >
            {/* Indicator strip: no hover/active reaction */}
            {isActive && !isDisabled && (
              <span
                className="absolute -left-[18px] top-1.5 h-11 w-0.5 rounded-full bg-primary pointer-events-none"
                aria-hidden
              />
            )}
            <span
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-[color,background-color,transform] duration-200 ease-out',
                'group-active:scale-[0.88]',
                isActive ? 'bg-surface-subtle' : 'group-hover:bg-surface-hover',
                isDisabled && '!bg-transparent !cursor-not-allowed'
              )}
            >
              <Icon
                size={24}
                weight={isActive ? 'fill' : 'regular'}
                className={cn('shrink-0', isActive ? 'text-primary' : isDisabled ? 'text-muted-foreground/30' : 'text-muted-foreground')}
                aria-hidden
              />
            </span>
            <span className={cn('block min-w-0 max-w-[56px] text-[11px] leading-tight text-center line-clamp-2', isActive ? 'text-foreground font-medium' : isDisabled ? 'text-muted-foreground/30' : 'text-muted-foreground')}>
              {t(item.labelKey)}
            </span>
          </button>
        )
      })}

      {/* Admin (moderator+ only): light divider + rail/drawer item, label "Admin"; badge when pending + reports > 0 */}
      {isModerator && (() => {
        const adminPath = '/admin'
        const isAdminActiveByPath = pathname.startsWith(adminPath)
        const isAdminActive =
          onRailItemClick && mobileSelectedSection != null
            ? mobileSelectedSection === 'admin'
            : isAdminActiveByPath
        const showBadge = totalBadge > 0
        const adminLabel = t('admin.navLabel')
        return (
          <>
            {/* Divider before Admin section (content width, tight margin) */}
            <div
              className="my-1 h-px w-14 shrink-0 bg-border/50 mx-auto"
              role="separator"
              aria-hidden
            />
            {isDrawer ? (
              <button
                key={adminPath}
                type="button"
                onClick={() => handleClick(adminPath)}
                className={cn(
                  navLinkClass,
                  'justify-start px-4',
                  isAdminActive && 'bg-surface-subtle'
                )}
                aria-current={isAdminActive ? 'page' : undefined}
                aria-label={adminLabel}
              >
                <ShieldCheck
                  size={20}
                  weight={isAdminActive ? 'fill' : 'regular'}
                  className={cn('shrink-0', isAdminActive ? 'text-foreground' : 'text-muted-foreground')}
                  aria-hidden
                />
                <span className="text-foreground text-sm font-medium flex-1 truncate">{adminLabel}</span>
                {showBadge && (
                  <Badge
                    variant="secondary"
                    className="h-5 min-w-[20px] px-1.5 text-[10px] font-semibold rounded-full shrink-0"
                  >
                    {totalBadge}
                  </Badge>
                )}
              </button>
            ) : (
              <button
                key={adminPath}
                type="button"
                onClick={() => handleRailClick(adminPath)}
                onDoubleClick={() => handleRailDoubleClick('admin')}
                className={cn(railItemClass, isAdminActive && 'relative')}
                aria-current={isAdminActive ? 'page' : undefined}
                aria-label={adminLabel}
              >
                {isAdminActive && (
                  <span
                    className="absolute -left-[18px] top-1.5 h-11 w-0.5 rounded-full bg-primary pointer-events-none"
                    aria-hidden
                  />
                )}
                <span
                  className={cn(
                    'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-[color,background-color,transform] duration-200 ease-out',
                    'group-active:scale-[0.88]',
                    isAdminActive ? 'bg-surface-subtle' : 'group-hover:bg-surface-hover'
                  )}
                >
                  <ShieldCheck
                    size={24}
                    weight={isAdminActive ? 'fill' : 'regular'}
                    className={cn('shrink-0', isAdminActive ? 'text-primary' : 'text-muted-foreground')}
                    aria-hidden
                  />
                  {showBadge && (
                    <Badge
                      variant="secondary"
                      className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 text-[9px] font-semibold rounded-full flex items-center justify-center"
                    >
                      {totalBadge}
                    </Badge>
                  )}
                </span>
                <span className={cn('block min-w-0 max-w-[56px] text-[11px] leading-tight text-center line-clamp-2', isAdminActive ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                  {adminLabel}
                </span>
              </button>
            )}
          </>
        )
      })()}

      {/* Spacer to push optional bottom block down (omit in rail so nav can scroll when content overflows) */}
      {isDrawer && <div className="min-h-0 flex-1" />}

      {/* Avatar (opens AccountSheet) – can be rendered in shared bottom bar instead */}
      {showAccount && (
        <div className={cn('shrink-0', isDrawer && 'p-2')}>
          <AccountSheet />
        </div>
      )}
    </>
  )

  const ariaLabel = t('appShell.nav.ariaLabel')

  if (isDrawer) {
    return (
      <nav className="flex h-full flex-col gap-1 py-4" aria-label={ariaLabel}>
        {content}
      </nav>
    )
  }

  return (
    <nav
      className="flex min-h-0 w-full flex-col gap-3.5 pt-3 pb-2 w-[72px] items-center px-2"
      aria-label={ariaLabel}
    >
      {content}
    </nav>
  )
}

export const AppShellNav = memo(AppShellNavInner)
