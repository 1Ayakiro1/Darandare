/**
 * Shared nav block for App Shell: logo, Home, Articles, Posts, Discuss, and avatar at bottom.
 * Used in left rail (desktop) and in mobile Drawer; variant controls spacing/size.
 */
import { useLocation, useNavigate } from 'react-router'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ShieldCheck } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { APP_SHELL_NAV_ITEMS, isMoreSectionPath } from './constants'
import { AccountSheet } from '@/components/AccountSheet'
import { useAdminRole } from '@/hooks/useAdminRole'
import { useAdminStats } from '@/hooks/useAdminStats'
import { Badge } from '@/components/ui/badge'

export type AppShellNavVariant = 'rail' | 'drawer'

interface AppShellNavProps {
  variant: AppShellNavVariant
  onNavigate?: () => void
  /** Whether to show AccountSheet avatar block at the bottom (rail + drawer). Defaults to true. */
  showAccount?: boolean
  /** Whether to show logo in rail (desktop). Defaults to true. Set false when logo is in cluster top bar. */
  showLogo?: boolean
}

const navLinkClass =
  'flex min-h-[44px] w-full min-w-[44px] items-center justify-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

/** Rail item: icon in square wrapper (hover/active bg) + label below; no scale on button so indicator strip stays static */
const railItemClass =
  'group flex flex-col items-center justify-center gap-1 min-h-[56px] w-11 shrink-0 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export function AppShellNav({ variant, onNavigate, showAccount = true, showLogo = true }: AppShellNavProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const isDrawer = variant === 'drawer'
  const { isModerator } = useAdminRole()
  const { totalBadge } = useAdminStats()

  const handleClick = (path: string) => {
    navigate(path)
    onNavigate?.()
  }

  const content = (
    <>
      {/* Logo: same size and rounded as avatar (rail), full "Aetheris" in drawer; optional in rail when cluster has top bar */}
      {((isDrawer || showLogo)) && (
        <Link
          to="/community"
          onClick={onNavigate}
          className={cn(
            'flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            isDrawer
              ? 'min-h-[44px] min-w-[44px] justify-start rounded-[var(--radius-md)] px-4 py-2.5 text-left hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98]'
              : 'h-11 w-11 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98]'
          )}
          aria-label="Aetheris"
        >
          {isDrawer ? (
            <span className="text-base font-semibold text-foreground">Aetheris</span>
          ) : (
            <img
              src="/aetheris_logo.svg"
              alt=""
              className="h-full w-full object-contain object-center invert opacity-90"
              width={44}
              height={44}
            />
          )}
        </Link>
      )}

      {/* Nav items: rail = icon + label below (Slack-style), drawer = icon + label beside */}
      {APP_SHELL_NAV_ITEMS.map((item, index) => {
        const Icon = item.icon
        const isActive =
          item.path === '/community'
            ? location.pathname === '/community'
            : item.path === '/community/more'
              ? isMoreSectionPath(location.pathname)
              : location.pathname.startsWith(item.path)
        if (isDrawer) {
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => handleClick(item.path)}
              className={cn(
                navLinkClass,
                'justify-start px-4',
                isActive && 'bg-surface-hover'
              )}
              aria-current={isActive ? 'page' : undefined}
              aria-label={t(item.labelKey)}
            >
              <Icon
                size={20}
                weight={isActive ? 'fill' : 'regular'}
                className={cn('shrink-0', isActive ? 'text-foreground' : 'text-muted-foreground')}
                aria-hidden
              />
              <span className="text-foreground text-sm font-medium">{t(item.labelKey)}</span>
            </button>
          )
        }
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => handleClick(item.path)}
            className={cn(railItemClass, isActive && 'relative', index === 0 && 'mt-2')}
            aria-current={isActive ? 'page' : undefined}
            aria-label={t(item.labelKey)}
          >
            {/* Indicator strip: no hover/active reaction */}
            {isActive && (
              <span
                className="absolute -left-[18px] top-1.5 h-11 w-0.5 rounded-full bg-primary pointer-events-none"
                aria-hidden
              />
            )}
            <motion.span
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors',
                isActive ? 'bg-surface-hover' : 'group-hover:bg-surface-hover'
              )}
              whileHover={{ scale: 1.06, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
              whileTap={{
                scale: 0.88,
                transition: { type: 'spring', stiffness: 400, damping: 18 },
              }}
            >
              <Icon
                size={24}
                weight={isActive ? 'fill' : 'regular'}
                className={cn('shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')}
                aria-hidden
              />
            </motion.span>
            <span className={cn('text-[9px] leading-tight text-center truncate max-w-[44px]', isActive ? 'text-foreground font-medium' : 'text-muted-foreground')}>
              {t(item.labelKey)}
            </span>
          </button>
        )
      })}

      {/* Admin (moderator+ only): light divider + rail/drawer item, label "Admin"; badge when pending + reports > 0 */}
      {isModerator && (() => {
        const adminPath = '/admin'
        const isAdminActive = location.pathname.startsWith(adminPath)
        const showBadge = totalBadge > 0
        const adminLabel = t('admin.navLabel')
        return (
          <>
            {/* Divider before Admin section (content width, tight margin) */}
            <div
              className="my-1 h-px w-11 shrink-0 bg-border/50 mx-auto"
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
                  isAdminActive && 'bg-surface-hover'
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
                onClick={() => handleClick(adminPath)}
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
                <motion.span
                  className={cn(
                    'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors',
                    isAdminActive ? 'bg-surface-hover' : 'group-hover:bg-surface-hover'
                  )}
                  whileHover={{ scale: 1.06, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
                  whileTap={{
                    scale: 0.88,
                    transition: { type: 'spring', stiffness: 400, damping: 18 },
                  }}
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
                </motion.span>
                <span className={cn('text-[9px] leading-tight text-center truncate max-w-[44px]', isAdminActive ? 'text-foreground font-medium' : 'text-muted-foreground')}>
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
      className="flex min-h-0 w-full flex-col gap-3.5 py-4 w-[80px] items-center px-2"
      aria-label={ariaLabel}
    >
      {content}
    </nav>
  )
}
