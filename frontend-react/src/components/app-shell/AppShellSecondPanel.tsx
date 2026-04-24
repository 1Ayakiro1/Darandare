/**
 * Contextual second panel: sub-nav per section (Telegram-style). No search; global search in TopBar.
 * For Forum (discussions): "Лента" + Discord-style category tree (groups + channel links).
 * On mobile: visible when mobileNavOpen; onNavigate closes nav after link click.
 */
import { useState, useRef, memo } from 'react'
import { Link } from 'react-router'
import { useScrollOnlyWhenOverflow } from '@/hooks/useScrollOnlyWhenOverflow'
import { useQuery } from '@tanstack/react-query'
import { CaretDown, CaretRight, Hash } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { getDiscussionCategoryDisplayName, getDiscussionCategoryGroupDisplayName, discussionCategoryGroupNameToSlug } from '@/lib/discussion-i18n'
import { cn } from '@/lib/utils'
import { getDiscussionCategories } from '@/api/discussionCategories'
import { getSubscribedBlogs, getBlogsWhereUserCanPublish } from '@/api/blogs'
import { getGroupIcon } from './discussionCategoryIcons'
import { SECOND_PANEL_CONFIG, ADMIN_SECOND_PANEL_GROUPS, CREATE_ARTICLE_STEPS } from './constants'
import { useAppShell } from './AppShellContext'
import { RealmSwitcher } from './RealmSwitcher'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { TABLET_BREAKPOINT } from '@/lib/constants'
import { queryKeys } from '@/lib/queryConstants'
import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper'
import type { AdminSecondPanelItem, AppShellSectionId } from './constants'
import { useAdminRole } from '@/hooks/useAdminRole'
import { useAdminStats } from '@/hooks/useAdminStats'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useCommunityBasePath, useRealmId, useRealm } from '@/hooks/useRealm'
import { useAuthStore } from '@/stores/authStore'
import { getUiCategoryForType } from '@/lib/notificationCategories'
import type { NotificationType } from '@/types/notification'
import { logger } from '@/lib/logger'

const linkBase =
  'flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export interface AppShellSecondPanelProps {
  pathname: string
  pathnameNormalized: string
  search: string
  section: AppShellSectionId
  /** Called when a link is clicked (e.g. on mobile close nav) */
  onNavigate?: () => void
}

function AppShellSecondPanelInner({
  pathname,
  pathnameNormalized,
  search,
  section: sectionProp,
  onNavigate,
}: AppShellSecondPanelProps) {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  const navRef = useRef<HTMLElement>(null)
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)
  const { mobileSelectedSection } = useAppShell()
  const searchParams = new URLSearchParams(search)
  /** On mobile: when user tapped rail item, show that section's items; else use section from layout. */
  const section = (isMobile && mobileSelectedSection != null) ? mobileSelectedSection : sectionProp
  const items = SECOND_PANEL_CONFIG[section]

  const toFullPath = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p
  const toFullPathWithSearch = (itemPath: string) =>
    itemPath.includes('?')
      ? toFullPath(itemPath.split('?')[0]) + '?' + itemPath.split('?').slice(1).join('?')
      : toFullPath(itemPath)
  const channelParam = section === 'discussions' ? searchParams.get('channel') : null
  const tabParam = section === 'discussions' ? searchParams.get('tab') : null
  const realmId = useRealmId()
  const realmSlug = useRealm()
  const user = useAuthStore((s) => s.user)
  const { canAccess } = useAdminRole()
  const { pendingCount, reportsCount, pendingAdsCount } = useAdminStats()

  const { data: categoryGroups = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['discussion-categories', realmId ?? ''],
    queryFn: () => getDiscussionCategories(realmId ?? null),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: 'always',
    enabled: section === 'discussions',
  })

  // Sidebar shows all subscriptions (no realm filter) so the list is never empty due to realm mismatch
  const { data: subscribedBlogs = [], isLoading: blogsLoading } = useQuery({
    queryKey: queryKeys.subscribedBlogs('all'),
    queryFn: () => getSubscribedBlogs(undefined),
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: 'always',
    enabled: section === 'posts',
  })

  const { data: ownedBlogs = [], isLoading: ownedBlogsLoading } = useQuery({
    queryKey: queryKeys.ownedBlogs(realmSlug ?? undefined),
    queryFn: () => getBlogsWhereUserCanPublish(realmId ?? undefined),
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: 'always',
    enabled: section === 'posts' && !!user,
  })

  const ownedBlogIds = new Set(ownedBlogs.map((b) => b.id))
  const subscribedOnly = subscribedBlogs.filter((b) => !ownedBlogIds.has(b.id))

  if (import.meta.env.DEV && section === 'posts') {
    logger.debug('[AppShellSecondPanel] posts section rendering', {
      subscribedBlogsCount: subscribedBlogs.length,
      ownedBlogsCount: ownedBlogs.length,
      subscribedOnlyCount: subscribedOnly.length,
      allSubscribedIds: subscribedBlogs.map(b => b.id),
      ownedIds: Array.from(ownedBlogIds),
    })
  }

  const navOverflowStyle = useScrollOnlyWhenOverflow(navRef, [
    section,
    categoryGroups.length,
    subscribedBlogs.length,
    ownedBlogs.length,
    items?.length ?? 0,
  ])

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
    const to = toFullPathWithSearch(item.path)
    const isDisabled = item.disabledForNonAdmins && !canAccess('moderator')
    
    if (isDisabled) {
      return (
        <div
          key={item.path}
          className={cn(linkBase, 'opacity-50 cursor-not-allowed')}
          title="Доступно только для администраторов"
        >
          <Icon
            size={20}
            weight="regular"
            className="shrink-0 text-muted-foreground/50"
            aria-hidden
          />
          <span className="text-muted-foreground/50 truncate">{t(item.labelKey)}</span>
        </div>
      )
    }
    
    return (
      <Link
        key={item.path}
        to={to}
        className={cn(linkBase, isActive && 'bg-surface-subtle')}
        aria-current={isActive ? 'page' : undefined}
        onClick={onNavigate}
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

  const getAdminItemBadge = (item: AdminSecondPanelItem): number | undefined => {
    if (item.badgeKey === 'moderation') return pendingCount
    if (item.badgeKey === 'reports') return reportsCount
    if (item.badgeKey === 'ads') return pendingAdsCount
    return undefined
  }

  const renderAdminItem = (item: AdminSecondPanelItem, isActive: boolean) => {
    const Icon = item.icon
    const badge = getAdminItemBadge(item)
    return (
      <Link
        key={item.path}
        to={item.path}
        className={cn(linkBase, isActive && 'bg-surface-subtle')}
        aria-current={isActive ? 'page' : undefined}
        onClick={onNavigate}
      >
        <Icon
          size={20}
          weight={isActive ? 'fill' : 'regular'}
          className={cn('shrink-0', isActive ? 'text-foreground' : 'text-muted-foreground')}
          aria-hidden
        />
        <span className="text-foreground truncate flex-1 min-w-0">{t(item.labelKey)}</span>
        {badge !== undefined && badge > 0 ? (
          <Badge
            variant="secondary"
            className="h-5 min-w-[20px] px-1.5 text-[10px] font-semibold rounded-full shrink-0"
          >
            {badge}
          </Badge>
        ) : null}
      </Link>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav
        ref={navRef}
        className="flex min-h-0 flex-1 flex-col gap-1 overscroll-contain px-3 pt-4 pb-3"
        style={navOverflowStyle}
        aria-label={t('appShell.secondPanel.ariaLabel')}
      >
        {section === 'admin' ? (
          <>
            {ADMIN_SECOND_PANEL_GROUPS.map((group) => {
              if (!canAccess(group.level)) return null
              const visibleItems = group.items.filter((item) => canAccess(item.level))
              if (visibleItems.length === 0) return null
              return (
                <div key={group.groupLabelKey} className="mt-2 first:mt-0">
                  <div
                    className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1 px-3 py-1"
                    role="presentation"
                  >
                    {t(group.groupLabelKey)}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {visibleItems.map((item) => {
                      const isActive =
                        pathname === item.path || (item.path !== '/admin' && pathname.startsWith(item.path + '/'))
                      return renderAdminItem(item, isActive)
                    })}
                  </div>
                </div>
              )
            })}
          </>
        ) : section === 'articles' && pathnameNormalized.startsWith('/community/articles/create') ? (
          <>
            {CREATE_ARTICLE_STEPS.map((item, index) => {
              const stepFromUrl = searchParams.get('step')
              const currentStep = stepFromUrl !== null ? parseInt(stepFromUrl, 10) : 0
              const isActive = currentStep === index
              return renderItem(item, isActive)
            })}
          </>
        ) : section === 'discussions' ? (
          <>
            {/* Разделы: Все обсуждения, Мои темы — same group/heading style as posts and admin */}
            <div className="mt-2 first:mt-0">
              <div
                className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1 px-3 py-1"
                role="presentation"
              >
                {t('appShell.secondPanel.discussions.sections')}
              </div>
              <div className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const itemTab = item.path.includes('tab=') ? item.path.split('tab=')[1]?.split('&')[0] : null
                  let isActive: boolean
                  if (itemTab === 'mine') {
                    isActive = pathname === toFullPath('/community/discussions') && tabParam === 'mine'
                  } else {
                    isActive = pathname === toFullPath('/community/discussions') && !channelParam && tabParam !== 'mine'
                  }
                  return renderItem(item, isActive)
                })}
              </div>
            </div>
            {/* Category tree: groups + channel links — no separator */}
            {categoriesLoading ? (
              <div className="mt-2 space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-6 w-3/4 rounded bg-muted/50 animate-pulse" />
                ))}
              </div>
            ) : (
              categoryGroups
                .filter((group) => {
                  const slug = discussionCategoryGroupNameToSlug(group.group_name)
                  return slug !== 'people-culture' && slug !== 'community'
                })
                .map((group) => {
                const isCollapsed = collapsedGroups.has(group.group_name)
                const groupLabel = getDiscussionCategoryGroupDisplayName(group.group_name, t)
                const GroupIcon = getGroupIcon(group.group_name)
                return (
                  <div key={group.group_name} className="mt-2">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.group_name)}
                      className={cn(
                        'flex w-full min-h-[44px] min-w-[44px] items-center gap-2 rounded-[var(--radius-md)] px-3 py-1.5 text-left transition-colors',
                        'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      )}
                      aria-expanded={!isCollapsed}
                    >
                      <GroupIcon
                        size={14}
                        weight="regular"
                        className="shrink-0 text-muted-foreground/70"
                        aria-hidden
                      />
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 truncate flex-1 min-w-0">
                        {groupLabel}
                      </span>
                      {isCollapsed ? (
                        <CaretRight size={14} weight="regular" className="shrink-0 text-muted-foreground/70" />
                      ) : (
                        <CaretDown size={14} weight="regular" className="shrink-0 text-muted-foreground/70" />
                      )}
                    </button>
                    <div
                      className="grid transition-[grid-template-rows] duration-200 ease-out"
                      style={{ gridTemplateRows: isCollapsed ? '0fr' : '1fr' }}
                    >
                      <div className="ml-1 mt-0.5 flex min-h-0 flex-col gap-0.5 overflow-hidden">
                        {group.categories.map((cat) => {
                          const isActive = channelParam === cat.slug
                          const to = `${communityBase}/discussions?channel=${encodeURIComponent(cat.slug)}`
                          const label = getDiscussionCategoryDisplayName(cat.slug, t, cat.name)
                          return (
                            <Link
                              key={cat.id}
                              to={to}
                              className={cn(
                                linkBase,
                                'py-2 min-h-[40px]',
                                isActive && 'bg-surface-subtle'
                              )}
                              aria-current={isActive ? 'page' : undefined}
                              title={cat.description ?? undefined}
                              onClick={onNavigate}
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
        ) : section === 'posts' ? (
          <>
            {/* Разделы: Лента, Каталог — same group structure and typography as admin (ОБЗОР, УПРАВЛЕНИЕ) */}
            <div className="mt-2 first:mt-0">
              <div
                className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1 px-3 py-1"
                role="presentation"
              >
                {t('appShell.secondPanel.posts.sections')}
              </div>
              <div className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const itemPath = item.path.split('?')[0]
                  const fullPath = toFullPath(itemPath)
                  const isActive = pathname === fullPath
                  return renderItem(item, isActive)
                })}
              </div>
            </div>
            {/* Мои блоги — same group/heading style, no separator */}
            {user && ownedBlogsLoading && (
              <div className="mt-2 space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-10 w-3/4 rounded bg-muted/50 animate-pulse" />
                ))}
              </div>
            )}
            {user && !ownedBlogsLoading && ownedBlogs.length > 0 && (
              <div className="mt-2">
                <div
                  className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1 px-3 py-1"
                  role="presentation"
                >
                  {t('appShell.secondPanel.posts.myBlogs')}
                </div>
                <div className="flex flex-col gap-0.5">
                  {ownedBlogs.map((blog) => {
                    const to = `${communityBase}/blogs/${blog.slug}`
                    const isActive = pathname === to || pathname.startsWith(to + '/')
                    return (
                      <Link
                        key={blog.id}
                        to={to}
                        className={cn(linkBase, 'px-2 py-2 min-h-[40px]', isActive && 'bg-surface-subtle')}
                        aria-current={isActive ? 'page' : undefined}
                        title={blog.name}
                        onClick={onNavigate}
                      >
                        <Avatar className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)]">
                          <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? blog.avatar_url ?? undefined} alt="" />
                          <AvatarFallback className="rounded-[var(--radius-sm)] text-xs font-medium" aria-hidden>
                            {blog.name.slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className={cn('truncate', isActive ? 'text-foreground' : 'text-muted-foreground')}>
                          {blog.name}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
            {/* Separator between "Мои блоги" and "Подписки" when both sections exist */}
            {user && !ownedBlogsLoading && ownedBlogs.length > 0 && !blogsLoading && subscribedOnly.length > 0 && (
              <div className="my-2 h-px shrink-0 bg-border/50" role="separator" aria-hidden />
            )}
            {/* Подписки — always show section when user is logged in so "Мои блоги" and "Подписки" are clearly separated */}
            {user && (
              <>
                {blogsLoading && (
                  <div className="mt-2 space-y-2">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-10 w-3/4 rounded bg-muted/50 animate-pulse" />
                    ))}
                  </div>
                )}
                {!blogsLoading && (
                  <div className="mt-2">
                    <div
                      className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1 px-3 py-1"
                      role="presentation"
                    >
                      {t('appShell.secondPanel.posts.subscriptions')}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {subscribedOnly.length > 0 ? (
                        subscribedOnly.map((blog) => {
                          const to = `${communityBase}/blogs/${blog.slug}`
                          const isActive = pathname === to || pathname.startsWith(to + '/')
                          return (
                            <Link
                              key={blog.id}
                              to={to}
                              className={cn(linkBase, 'px-2 py-2 min-h-[40px]', isActive && 'bg-surface-subtle')}
                              aria-current={isActive ? 'page' : undefined}
                              title={blog.name}
                              onClick={onNavigate}
                            >
                              <Avatar className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)]">
                                <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? blog.avatar_url ?? undefined} alt="" />
                                <AvatarFallback className="rounded-[var(--radius-sm)] text-xs font-medium" aria-hidden>
                                  {blog.name.slice(0, 1).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className={cn('truncate', isActive ? 'text-foreground' : 'text-muted-foreground')}>
                                {blog.name}
                              </span>
                            </Link>
                          )
                        })
                      ) : (
                        <p className="px-3 py-2 text-xs text-muted-foreground">
                          {t('appShell.secondPanel.posts.subscriptionsEmpty')}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {section === 'home' && (
              <div className="mb-0">
                <div
                  className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1 px-3 py-1"
                  role="presentation"
                >
                  {t('appShell.secondPanel.home.realmSection')}
                </div>
                <div className="px-1">
                  <RealmSwitcher />
                </div>
                <div className="mt-2 h-px shrink-0 bg-border/50" role="separator" aria-hidden />
              </div>
            )}

            {items.length > 0 && (
              <div className="mt-2 first:mt-0">
                <div
                  className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1 px-3 py-1"
                  role="presentation"
                >
                  {t('appShell.secondPanel.posts.sections')}
                </div>
                <div className="flex flex-col gap-0.5">
                  {items.map((item) => {
                    const itemPath = item.path.split('?')[0]
                    const fullPath = toFullPath(itemPath)
                    const fullTo = toFullPathWithSearch(item.path)
                    const hasQuery = item.path.includes('?')
                    let isActive: boolean

                    if (section === 'notifications') {
                      const categoryParam = searchParams.get('category')
                      const filterParam = searchParams.get('filter')
                      const typeParam = searchParams.get('type')
                      const itemType = item.path.includes('type=')
                        ? (item.path.split('type=')[1]?.split('&')[0] as NotificationType | undefined)
                        : undefined
                      const itemFilter = item.path.includes('filter=')
                        ? item.path.split('filter=')[1]?.split('&')[0]
                        : undefined

                      if (item.path.includes('/community/settings/notifications')) {
                        isActive =
                          pathname === toFullPath('/community/settings/notifications') ||
                          pathname.startsWith(toFullPath('/community/settings/notifications') + '/')
                      } else if (!hasQuery) {
                        isActive =
                          pathname === fullPath &&
                          (!filterParam || filterParam === 'all') &&
                          (!categoryParam || categoryParam === 'all')
                      } else if (itemFilter) {
                        isActive =
                          pathname === toFullPath('/community/notifications') && filterParam === itemFilter
                      } else if (itemType) {
                        const itemCategory = getUiCategoryForType(itemType)
                        const currentCategory =
                          categoryParam ?? (typeParam ? getUiCategoryForType(typeParam as NotificationType) : 'all')
                        const filterMatch =
                          !filterParam || filterParam === 'all' ? !itemFilter : filterParam === itemFilter
                        isActive =
                          pathname === toFullPath('/community/notifications') &&
                          filterMatch &&
                          currentCategory === itemCategory &&
                          (!typeParam || typeParam === itemType)
                      } else {
                        isActive = pathname + search === fullTo
                      }
                    } else if (hasQuery) {
                      isActive = pathname + search === fullTo
                    } else if (pathname === fullPath) {
                      isActive = true
                    } else if (pathname.startsWith(fullPath + '/')) {
                      const subPath = pathname.slice(fullPath.length + 1)
                      const firstSegment = subPath.split('/')[0]
                      const reserved = ['trending', 'create']
                      isActive = !reserved.includes(firstSegment)
                    } else {
                      isActive = false
                    }

                    return renderItem(item, isActive)
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </nav>
    </div>
  )
}

export const AppShellSecondPanel = memo(AppShellSecondPanelInner)
