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
}

const navLinkClass =
  'flex min-h-[44px] w-full min-w-[44px] items-center justify-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export function AppShellNav({ variant, onNavigate }: AppShellNavProps) {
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
      {/* Logo: icon "A" in rail (Slack-style narrow), full "Aetheris" in drawer */}
      <Link
        to="/community"
        onClick={onNavigate}
        className={cn(
          'flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius-md)] px-2 py-2.5 font-semibold text-foreground transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          isDrawer && 'justify-start px-4 text-left'
        )}
        aria-label="Aetheris"
      >
        {isDrawer ? (
          <span className="text-base">Aetheris</span>
        ) : (
          <span className="text-xl font-bold">A</span>
        )}
      </Link>

      {/* Nav items: icon-only in rail (Slack-style), icon+label in drawer */}
      {APP_SHELL_NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const isActive =
          item.path === '/community'
            ? location.pathname === '/community'
            : location.pathname.startsWith(item.path)
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => handleClick(item.path)}
            className={cn(
              navLinkClass,
              !isDrawer && 'justify-center px-2',
              isDrawer && 'justify-start px-4',
              isActive && 'bg-surface-hover'
            )}
            aria-current={isActive ? 'page' : undefined}
            aria-label={t(item.labelKey)}
          >
            <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className={cn('text-foreground', !isDrawer && 'sr-only', isDrawer && 'text-sm font-medium')}>
              {t(item.labelKey)}
            </span>
          </button>
        )
      })}

      {/* Spacer to push avatar to bottom */}
      <div className="min-h-0 flex-1" />

      {/* Avatar (opens AccountSheet) */}
      <div className={cn('shrink-0', isDrawer && 'p-2')}>
        <AccountSheet />
      </div>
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
      className="flex h-full w-full flex-col gap-1 py-4 w-[72px] items-center px-2"
      aria-label={ariaLabel}
    >
      {content}
    </nav>
  )
}
