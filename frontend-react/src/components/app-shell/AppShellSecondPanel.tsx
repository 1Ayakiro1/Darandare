/**
 * Contextual second panel: search at top (same height as TopBar), sub-nav per section (Telegram-style).
 * Rendered only on desktop (lg+); hidden on mobile.
 */
import { useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { getSectionFromPath, SECOND_PANEL_CONFIG } from './constants'

export function AppShellSecondPanel() {
  const { t } = useTranslation()
  const location = useLocation()
  const pathname = location.pathname
  const search = location.search ?? ''
  const section = getSectionFromPath(pathname)
  const items = SECOND_PANEL_CONFIG[section]
  const [searchQuery, setSearchQuery] = useState('')

  return (
    <div className="flex h-full flex-col min-h-0">
      {/* Top: search only, h-14 to align with TopBar */}
      <div className="flex h-14 shrink-0 items-center border-b border-border/50 px-3">
        <div className="relative flex min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            placeholder={t('appShell.secondPanel.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 pl-8 pr-2 text-sm"
            aria-label={t('appShell.secondPanel.searchPlaceholder')}
          />
        </div>
      </div>

      {/* Scrollable section list */}
      <nav
        className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3 min-h-0"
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
              <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="text-foreground truncate">{t(item.labelKey)}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
