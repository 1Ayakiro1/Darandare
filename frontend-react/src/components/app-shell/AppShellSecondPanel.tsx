/**
 * Contextual second panel: sub-nav per section (Telegram-style). No search; global search in TopBar.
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
    <div className="flex h-full flex-col min-h-0">
      {/* Scrollable section list; pt-4 to align with rail nav first item */}
      <nav
        className="flex flex-1 flex-col gap-1 overflow-y-auto pt-4 px-3 pb-3 min-h-0"
        aria-label={t('appShell.secondPanel.ariaLabel')}
      >
        {items.map((item) => {
          const Icon = item.icon
          const itemPath = item.path.split('?')[0]
          const hasQuery = item.path.includes('?')
          let isActive: boolean
          if (hasQuery) {
            isActive = pathname + search === item.path
          } else if (pathname === itemPath) {
            isActive = true
          } else if (pathname.startsWith(itemPath + '/')) {
            // Feed "Лента" (/community/articles) must not be active on sub-routes explore/trending
            const subPath = pathname.slice(itemPath.length + 1)
            const firstSegment = subPath.split('/')[0]
            const reserved = ['explore', 'trending', 'create']
            isActive = !reserved.includes(firstSegment)
          } else {
            isActive = false
          }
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
              <Icon
                size={20}
                weight={isActive ? 'fill' : 'regular'}
                className={cn('shrink-0', isActive ? 'text-foreground' : 'text-muted-foreground')}
                aria-hidden
              />
              <span className="text-foreground truncate">{t(item.labelKey)}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
