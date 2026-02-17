/**
 * Shared nav block for App Shell: logo, Home, Articles, Posts, Discuss, and avatar at bottom.
 * Used in left rail (desktop) and in mobile Drawer; variant controls spacing/size.
 */
import { useLocation, useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { APP_SHELL_NAV_ITEMS } from './constants'
import { AccountSheet } from '@/components/AccountSheet'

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

/** Rail item: icon above label (Telegram/Slack-style), single column, compact */
const railItemClass =
  'flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] py-2 min-h-[44px] w-full transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export function AppShellNav({ variant, onNavigate, showAccount = true, showLogo = true }: AppShellNavProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const isDrawer = variant === 'drawer'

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
              : 'h-8 w-8 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-border/60 bg-muted hover:border-primary/40 hover:bg-surface-hover active:scale-[0.98] sm:h-9 sm:w-9'
          )}
          aria-label="Aetheris"
        >
          {isDrawer ? (
            <span className="text-base font-semibold text-foreground">Aetheris</span>
          ) : (
            <img
              src="/aetheris_app_logo.png"
              alt=""
              className="h-full w-full object-cover object-center invert dark:invert-0"
              width={36}
              height={36}
            />
          )}
        </Link>
      )}

      {/* Nav items: rail = icon + label below (Slack-style), drawer = icon + label beside */}
      {APP_SHELL_NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const isActive =
          item.path === '/community'
            ? location.pathname === '/community'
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
              <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="text-foreground text-sm font-medium">{t(item.labelKey)}</span>
            </button>
          )
        }
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => handleClick(item.path)}
            className={cn(railItemClass, isActive && 'bg-surface-hover')}
            aria-current={isActive ? 'page' : undefined}
            aria-label={t(item.labelKey)}
          >
            <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="text-[10px] leading-tight text-muted-foreground text-center max-w-[72px] truncate">
              {t(item.labelKey)}
            </span>
          </button>
        )
      })}

      {/* Spacer to push optional bottom block down */}
      <div className="min-h-0 flex-1" />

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
      className="flex h-full w-full flex-col gap-1 py-4 w-[80px] items-center px-2"
      aria-label={ariaLabel}
    >
      {content}
    </nav>
  )
}
