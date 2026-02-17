/**
 * Contextual second panel: sub-nav per section (Telegram-style). No search; global search in TopBar.
 * For Forum (discussions): "Лента" + Discord-style category tree (groups + channel links).
 * Rendered only on desktop (lg+); hidden on mobile.
 */
import { useState } from 'react'
import { useLocation, useSearchParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CaretDown, CaretRight, Hash } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { getDiscussionCategories } from '@/api/discussionCategories'
import { getGroupIcon } from './discussionCategoryIcons'
import { getSectionFromPath, SECOND_PANEL_CONFIG } from './constants'

const linkBase =
  'flex min-h-[44px] min-w-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export function AppShellSecondPanel() {
  const { t } = useTranslation()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const pathname = location.pathname
  const search = location.search ?? ''
  const section = getSectionFromPath(pathname)
  const items = SECOND_PANEL_CONFIG[section]
  const channelParam = section === 'discussions' ? searchParams.get('channel') : null
  const tabParam = section === 'discussions' ? searchParams.get('tab') : null

  const { data: categoryGroups = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['discussion-categories'],
    queryFn: getDiscussionCategories,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: 'always',
    enabled: section === 'discussions',
  })

  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set())
  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupName)) next.delete(groupName)
      else next.add(groupName)
      return next
    })
  }

  const renderItem = (item: (typeof items)[0], isActive: boolean) => {
    const Icon = item.icon
    return (
      <Link
        key={item.path}
        to={item.path}
        className={cn(linkBase, isActive && 'bg-surface-hover')}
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
  }

  return (
    <div className="flex h-full flex-col min-h-0">
      <nav
        className="flex flex-1 flex-col gap-1 overflow-y-auto pt-4 px-3 pb-3 min-h-0"
        aria-label={t('appShell.secondPanel.ariaLabel')}
      >
        {section === 'discussions' ? (
          <>
            {/* Все обсуждения, Закладки, Мои темы, Предложить тему */}
            {items.map((item) => {
              const itemPath = item.path.split('?')[0]
              const itemTab = item.path.includes('tab=') ? item.path.split('tab=')[1]?.split('&')[0] : null
              let isActive: boolean
              if (itemPath === '/community/discussions/create') {
                isActive = pathname === '/community/discussions/create'
              } else if (itemPath === '/reading-list') {
                isActive = pathname === '/reading-list'
              } else if (itemTab === 'mine') {
                isActive = pathname === '/community/discussions' && tabParam === 'mine'
              } else {
                isActive = pathname === '/community/discussions' && !channelParam && tabParam !== 'mine'
              }
              return renderItem(item, isActive)
            })}
            <div className="my-2 h-px shrink-0 bg-border/50" role="separator" aria-hidden />
            {/* Category tree: groups + channel links */}
            {categoriesLoading ? (
              <div className="mt-2 space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-6 w-3/4 rounded bg-muted/50 animate-pulse" />
                ))}
              </div>
            ) : (
              categoryGroups.map((group) => {
                const isCollapsed = collapsedGroups.has(group.group_name)
                const groupLabel =
                  t(`discussions.categoryGroups.${group.group_name}`) !==
                  `discussions.categoryGroups.${group.group_name}`
                    ? t(`discussions.categoryGroups.${group.group_name}`)
                    : group.group_name
                const GroupIcon = getGroupIcon(group.group_name)
                return (
                  <div key={group.group_name} className="mt-2">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.group_name)}
                      className={cn(
                        'flex w-full min-h-[44px] min-w-[44px] items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors',
                        'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      )}
                      aria-expanded={!isCollapsed}
                    >
                      <GroupIcon
                        size={16}
                        weight="regular"
                        className="shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground truncate flex-1 min-w-0">
                        {groupLabel}
                      </span>
                      {isCollapsed ? (
                        <CaretRight size={16} weight="regular" className="shrink-0 text-muted-foreground" />
                      ) : (
                        <CaretDown size={16} weight="regular" className="shrink-0 text-muted-foreground" />
                      )}
                    </button>
                    <div
                      className="grid transition-[grid-template-rows] duration-200 ease-out"
                      style={{ gridTemplateRows: isCollapsed ? '0fr' : '1fr' }}
                    >
                      <div className="ml-1 mt-0.5 flex min-h-0 flex-col gap-0.5 overflow-hidden">
                        {group.categories.map((cat) => {
                          const isActive = channelParam === cat.slug
                          const to = `/community/discussions?channel=${encodeURIComponent(cat.slug)}`
                          const label =
                            t(`discussions.categories.${cat.slug}`) !== `discussions.categories.${cat.slug}`
                              ? t(`discussions.categories.${cat.slug}`)
                              : cat.name
                          return (
                            <Link
                              key={cat.id}
                              to={to}
                              className={cn(
                                linkBase,
                                'py-2 min-h-[40px]',
                                isActive && 'bg-surface-hover'
                              )}
                              aria-current={isActive ? 'page' : undefined}
                              title={cat.description ?? undefined}
                            >
                              <Hash
                                size={16}
                                weight="regular"
                                className={cn('shrink-0', isActive ? 'text-foreground' : 'text-muted-foreground')}
                                aria-hidden
                              />
                              <span className={cn('truncate', isActive ? 'text-foreground' : 'text-muted-foreground')}>
                                {label}
                              </span>
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </>
        ) : (
          items.map((item) => {
            const Icon = item.icon
            const itemPath = item.path.split('?')[0]
            const hasQuery = item.path.includes('?')
            let isActive: boolean
            if (hasQuery) {
              isActive = pathname + search === item.path
            } else if (pathname === itemPath) {
              isActive = true
            } else if (pathname.startsWith(itemPath + '/')) {
              const subPath = pathname.slice(itemPath.length + 1)
              const firstSegment = subPath.split('/')[0]
              const reserved = ['explore', 'trending', 'create']
              isActive = !reserved.includes(firstSegment)
            } else {
              isActive = false
            }
            return renderItem(item, isActive)
          })
        )}
      </nav>
    </div>
  )
}
