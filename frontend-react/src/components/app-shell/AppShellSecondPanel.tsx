/**
 * Contextual second panel: sub-nav per section (Articles, Posts, Discussions, Home).
 * Rendered only on desktop (lg+); hidden on mobile.
 */
import { useLocation, Link } from 'react-router-dom'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { getSectionFromPath, SECOND_PANEL_CONFIG } from './constants'

export function AppShellSecondPanel() {
  const { t } = useTranslation()
  const location = useLocation()
  const pathname = location.pathname
  const search = location.search ?? ''
  const section = getSectionFromPath(pathname)
  const items = SECOND_PANEL_CONFIG[section]

  return (
    <nav
      className="flex flex-col overflow-y-auto p-2"
      aria-label={t('appShell.secondPanel.ariaLabel')}
    >
      {items.map((item) => {
        const Icon = item.icon
        const itemPath = item.path.split('?')[0]
        const hasQuery = item.path.includes('?')
        const isActive = hasQuery
          ? pathname + search === item.path
          : pathname === itemPath || pathname.startsWith(itemPath + '/')
        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              'flex min-h-[44px] min-w-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors',
              'hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isActive && 'bg-surface-hover'
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="text-foreground">{t(item.labelKey)}</span>
          </Link>
        )
      })}
    </nav>
  )
}
