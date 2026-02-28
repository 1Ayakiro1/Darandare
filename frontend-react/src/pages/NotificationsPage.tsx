import { useMemo, useCallback, useEffect, useRef, memo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Loader2,
  ArrowDown,
  Megaphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import {
  COMMUNITY_PAGE_CONTENT_CLASS,
  MOBILE_BREAKPOINT,
  TABLET_BREAKPOINT,
  FEED_CONTENT_WRAPPER_CLASS,
  FEED_CARD_GAP_CLASS,
} from '@/lib/constants'
import { useTranslation } from '@/hooks/useTranslation'
import { usePullToRefresh, PULL_THRESHOLD } from '@/hooks/usePullToRefresh'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { Notification, NotificationType } from '@/types/notification'
import { NOTIFICATION_TYPES } from '@/types/notification'
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '@/api/notifications'
import type { GetNotificationsOptions } from '@/api/notifications'
import { toast } from 'sonner'
import { logger } from '@/lib/logger'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { useAuthStore } from '@/stores/authStore'
import {
  getNotificationIcon,
  formatNotificationMessage,
  getNotificationCategory,
  getNotificationNavigationPath,
  formatNotificationDateKey,
} from '@/lib/notifications'
import { timeAgo } from '@/lib/date'
import { queryKeys, NOTIFICATIONS_STALE_TIME, NOTIFICATIONS_GC_TIME } from '@/lib/queryConstants'
import type { NotificationsListFilter } from '@/lib/queryConstants'
import {
  type NotificationStatusFilter,
  type NotificationUiCategory,
  countByUiCategory,
  filterNotificationsByStatus,
  filterNotificationsByUiCategory,
  getUiCategoryForType,
} from '@/lib/notificationCategories'

const STATUS_OPTIONS: { value: NotificationStatusFilter; translationKey: string }[] = [
  { value: 'all', translationKey: 'notifications.filters.all' },
  { value: 'unread', translationKey: 'notifications.filters.unread' },
  { value: 'read', translationKey: 'notifications.filters.read' },
]

const CATEGORY_OPTIONS: { value: NotificationUiCategory; translationKey: string }[] = [
  { value: 'all', translationKey: 'notifications.categories.all' },
  { value: 'comments', translationKey: 'notifications.categories.comments' },
  { value: 'reactions', translationKey: 'notifications.categories.reactions' },
  { value: 'followers', translationKey: 'notifications.categories.followers' },
  { value: 'posts', translationKey: 'notifications.categories.posts' },
  { value: 'system', translationKey: 'notifications.categories.system' },
]

const VALID_STATUS_VALUES = new Set<NotificationStatusFilter>(STATUS_OPTIONS.map((o) => o.value))
const VALID_CATEGORY_VALUES = new Set<NotificationUiCategory>(CATEGORY_OPTIONS.map((o) => o.value))

export default function NotificationsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  /** Same as app shell: show category tabs when bottom bar is visible / left nav is drawer (TABLET_BREAKPOINT). */
  const showCategoryTabs = useMediaQuery(TABLET_BREAKPOINT)

  const filterParam = searchParams.get('filter')
  const typeParam = searchParams.get('type')
  const categoryParam = searchParams.get('category') as NotificationUiCategory | null

  const statusFilter: NotificationStatusFilter = VALID_STATUS_VALUES.has(
    (filterParam as NotificationStatusFilter) || 'all'
  )
    ? ((filterParam as NotificationStatusFilter) || 'all')
    : 'all'

  let selectedCategory: NotificationUiCategory = 'all'
  if (categoryParam && VALID_CATEGORY_VALUES.has(categoryParam)) {
    selectedCategory = categoryParam
  } else if (typeParam && (NOTIFICATION_TYPES as readonly string[]).includes(typeParam)) {
    selectedCategory = getUiCategoryForType(typeParam as NotificationType)
  }

  const listFilter = useMemo((): NotificationsListFilter => {
    const filterValue: NotificationsListFilter['filter'] =
      statusFilter === 'all' ? undefined : statusFilter
    if (!filterValue) return {}
    return { filter: filterValue }
  }, [statusFilter])

  const listKey = queryKeys.notificationsList(listFilter)
  const apiOptions: GetNotificationsOptions = useMemo(() => {
    const options: GetNotificationsOptions = {}
    if (statusFilter === 'unread') {
      options.isRead = false
    } else if (statusFilter === 'read') {
      options.isRead = true
    }
    return options
  }, [statusFilter])

  const handlePullToRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.notificationsPrefix() })
  }, [queryClient])
  const { pullDistance, isRefreshing } = usePullToRefresh({
    onRefresh: handlePullToRefresh,
    enabled: isMobile,
  })
  const handleRateLimitError = useRateLimitHandler()

  // Fetch notifications (filtered by URL); only when authenticated to avoid "Not authenticated" errors during auth init/refresh
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: listKey,
    queryFn: () => getNotifications(0, 100, apiOptions),
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    enabled: isAuthenticated,
  })

  // Fetch unread count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: queryKeys.notificationsUnreadCount(),
    queryFn: getUnreadCount,
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    enabled: isAuthenticated,
  })

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: markAsRead,
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationsPrefix() })
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationsUnreadCount() })

      const previousNotifications = queryClient.getQueryData<Notification[]>(listKey)
      const previousUnreadCount = queryClient.getQueryData<number>(queryKeys.notificationsUnreadCount())

      if (previousNotifications) {
        const readAt = new Date().toISOString()
        queryClient.setQueryData<Notification[]>(listKey, (old) =>
          old?.map((n) =>
            n.id === notificationId ? { ...n, isRead: true, readAt } : n
          )
        , { updatedAt: Date.now() })
      }

      if (previousUnreadCount !== undefined) {
        queryClient.setQueryData<number>(queryKeys.notificationsUnreadCount(), (old) => {
          if (old === undefined) return 0
          return Math.max(0, old - 1)
        }, { updatedAt: Date.now() })
      }

      return { previousNotifications, previousUnreadCount }
    },
    onError: (err, _notificationId, context) => {
      if (handleRateLimitError(err)) {
        if (context?.previousNotifications) {
          queryClient.setQueryData(listKey, context.previousNotifications)
        }
        if (context?.previousUnreadCount !== undefined) {
          queryClient.setQueryData(queryKeys.notificationsUnreadCount(), context.previousUnreadCount)
        }
        return
      }
      logger.error('[NotificationsPage] markAsRead onError:', err)
      if (context?.previousNotifications) {
        queryClient.setQueryData(listKey, context.previousNotifications)
      }
      if (context?.previousUnreadCount !== undefined) {
        queryClient.setQueryData(queryKeys.notificationsUnreadCount(), context.previousUnreadCount)
      }
    },
    onSuccess: (updatedNotification, notificationId) => {
      logger.debug('[NotificationsPage] markAsRead onSuccess:', {
        notificationId,
        updatedNotification,
      })

      queryClient.setQueryData<Notification[]>(listKey, (old) => {
        if (!old) {
          logger.warn('[NotificationsPage] No old notifications data to update')
          return old
        }
        return old.map((n) =>
          n.id === notificationId
            ? { ...n, isRead: updatedNotification.isRead, readAt: updatedNotification.readAt }
            : n
        )
      }, { updatedAt: Date.now() })

      queryClient.setQueryData<number>(queryKeys.notificationsUnreadCount(), (old) => {
        if (old === undefined) return 0
        return Math.max(0, old - 1)
      }, { updatedAt: Date.now() })

      queryClient.invalidateQueries({ queryKey: queryKeys.notificationsPrefix() })
    },
  })

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: markAllAsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationsPrefix() })
      const previousNotifications = queryClient.getQueryData<Notification[]>(listKey)
      if (previousNotifications) {
        const now = new Date().toISOString()
        queryClient.setQueryData<Notification[]>(listKey, (old) =>
          old?.map((n) => ({ ...n, isRead: true, readAt: now }))
        )
      }
      return { previousNotifications }
    },
    onError: (err, _variables, context) => {
      if (handleRateLimitError(err)) {
        if (context?.previousNotifications) {
          queryClient.setQueryData(listKey, context.previousNotifications)
        }
        return
      }
      if (context?.previousNotifications) {
        queryClient.setQueryData(listKey, context.previousNotifications)
      }
    },
    onSuccess: () => {
      queryClient.setQueryData<number>(queryKeys.notificationsUnreadCount(), 0)
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationsPrefix() })
    },
  })

  const getCategoryLabel = useCallback(
    (key: string) => {
      if (key === 'today') return t('notifications.groups.today')
      if (key === 'yesterday') return t('notifications.groups.yesterday')
      return formatNotificationDateKey(key)
    },
    [t]
  )

  const filteredNotifications = useMemo(() => {
    const byStatus = filterNotificationsByStatus(notifications, statusFilter)
    return filterNotificationsByUiCategory(byStatus, selectedCategory)
  }, [notifications, statusFilter, selectedCategory])

  const categoryCounts = useMemo(
    () => countByUiCategory(notifications, statusFilter),
    [notifications, statusFilter]
  )

  // Add computed fields to notifications (category = 'today' | 'yesterday' | YYYY-MM-DD)
  const enrichedNotifications = useMemo(() => {
    return filteredNotifications.map((notification) => ({
      ...notification,
      message: formatNotificationMessage(notification, t),
      category: getNotificationCategory(notification.createdAt),
      isUnread: !notification.isRead,
    }))
  }, [filteredNotifications, t])

  const groupedNotifications = useMemo(() => {
    return enrichedNotifications.reduce<Record<string, Notification[]>>(
      (acc, notification) => {
        const category = notification.category ?? ''
        if (!acc[category]) acc[category] = []
        acc[category].push(notification)
        return acc
      },
      {}
    )
  }, [enrichedNotifications])

  const orderedGroupKeys = useMemo(() => {
    const keys = Object.keys(groupedNotifications)
    const today = 'today'
    const yesterday = 'yesterday'
    const dateKeys = keys.filter((k) => k !== today && k !== yesterday).sort((a, b) => b.localeCompare(a))
    const result: string[] = []
    if (keys.includes(today)) result.push(today)
    if (keys.includes(yesterday)) result.push(yesterday)
    result.push(...dateKeys)
    return result
  }, [groupedNotifications])

  const handleMarkRead = useCallback(
    (id: string) => {
      markAsReadMutation.mutate(id)
    },
    [markAsReadMutation]
  )

  const markAllAsReadMutateRef = useRef(markAllAsReadMutation.mutate)
  markAllAsReadMutateRef.current = markAllAsReadMutation.mutate

  useEffect(() => {
    // When leaving the notifications page, mark all as read if there are any unread
    return () => {
      if (unreadCount > 0) {
        markAllAsReadMutateRef.current()
      }
    }
  }, [unreadCount])

  const handleStatusChange = useCallback(
    (next: NotificationStatusFilter) => {
      if (!VALID_STATUS_VALUES.has(next)) return
      setSearchParams((prev) => {
        const nextParams = new URLSearchParams(prev)
        if (next === 'all') {
          nextParams.delete('filter')
        } else {
          nextParams.set('filter', next)
        }
        return nextParams
      })
    },
    [setSearchParams]
  )

  const handleCategoryChange = useCallback(
    (next: NotificationUiCategory) => {
      if (!VALID_CATEGORY_VALUES.has(next)) return
      setSearchParams((prev) => {
        const nextParams = new URLSearchParams(prev)
        if (next === 'all') {
          nextParams.delete('category')
        } else {
          nextParams.set('category', next)
        }
        nextParams.delete('type')
        return nextParams
      })
    },
    [setSearchParams]
  )

  if (isLoading) {
    return (
      <div className="min-h-screen app-surface">
        <div className={COMMUNITY_PAGE_CONTENT_CLASS}>
          <div className={FEED_CONTENT_WRAPPER_CLASS}>
            <Card>
              <CardContent className="flex items-center justify-center py-8 sm:py-12 lg:py-16">
                <p className="text-sm text-muted-foreground">{t('common.loading') || 'Loading...'}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen app-surface relative">
      {(pullDistance > 0 || isRefreshing) && isMobile && (() => {
        const progress = Math.min(pullDistance / PULL_THRESHOLD, 1)
        const ready = pullDistance >= PULL_THRESHOLD
        const circumference = 2 * Math.PI * 10
        const strokeOffset = circumference * (1 - progress)
        return (
          <div
            className="fixed left-0 right-0 top-0 z-[100] flex items-center justify-center pt-[env(safe-area-inset-top)] h-12 pointer-events-none will-change-transform"
            style={{
              transform: `translateY(${isRefreshing ? 4 : Math.min(pullDistance * 0.6, 56)}px)`,
              opacity: isRefreshing ? 1 : Math.max(progress * 1.2, 0),
              transition: pullDistance === 0 && !isRefreshing
                ? 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.25s ease'
                : 'none',
            }}
            aria-live="polite"
            aria-busy={isRefreshing}
          >
            <div
              className={cn(
                'relative flex items-center justify-center rounded-full h-9 w-9 shadow-md border border-border/40',
                'bg-background/95 backdrop-blur-md',
                isRefreshing && 'animate-pulse'
              )}
              style={{
                transform: `scale(${isRefreshing ? 1 : 0.7 + progress * 0.3})`,
                transition: pullDistance === 0 && !isRefreshing
                  ? 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1)'
                  : 'transform 0.08s ease-out',
              }}
            >
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 36 36" fill="none" aria-hidden>
                <circle cx="18" cy="18" r="10" stroke="hsl(var(--primary) / 0.15)" strokeWidth="2" fill="none" />
                {!isRefreshing && (
                  <circle
                    cx="18" cy="18" r="10"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-[stroke-dashoffset] duration-100 ease-out"
                  />
                )}
              </svg>
              {isRefreshing ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
              ) : (
                <ArrowDown
                  className="h-3.5 w-3.5 text-primary/80 transition-transform duration-200 ease-out"
                  style={{ transform: ready ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  aria-hidden
                />
              )}
            </div>
          </div>
        )
      })()}
      <div className={COMMUNITY_PAGE_CONTENT_CLASS} role="region" aria-label={t('notifications.title')}>
        <div className={FEED_CONTENT_WRAPPER_CLASS}>
          {showCategoryTabs && (
            <div
              className="relative -mx-2 flex gap-2 overflow-x-auto px-2 pb-1 scrollbar-hide sm:mx-0 sm:px-0"
              role="tablist"
              aria-label={t('notifications.title')}
            >
              {CATEGORY_OPTIONS.map((option) => {
                const isActive = selectedCategory === option.value
                const count = categoryCounts[option.value] ?? 0
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={cn(
                      'relative shrink-0 min-h-[32px] rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/50 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                    )}
                    onClick={() => handleCategoryChange(option.value)}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span>{t(option.translationKey)}</span>
                      <span
                        className={cn(
                          'text-[10px]',
                          isActive ? 'opacity-90' : 'opacity-70'
                        )}
                      >
                        {count}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {orderedGroupKeys.map((categoryKey) => {
            const notifications = groupedNotifications[categoryKey]
            if (!notifications || notifications.length === 0) {
              return null
            }

            return (
              <div key={categoryKey} className="space-y-2">
                <div className="flex items-center gap-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:text-sm">
                    {getCategoryLabel(categoryKey)}
                  </h2>
                  <Separator className="flex-1" />
                </div>
                <div className={FEED_CARD_GAP_CLASS}>
                  {notifications.map((notification) => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      onMarkRead={handleMarkRead}
                    />
                  ))}
                </div>
              </div>
            )
          })}

          {enrichedNotifications.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-8 sm:py-12 lg:py-16 text-center px-4">
                <Bell className="mb-3 sm:mb-4 h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />
                <CardTitle className="text-sm sm:text-base lg:text-lg">{t('notifications.noNotifications')}</CardTitle>
                <CardDescription className="mt-2 max-w-sm text-xs sm:text-sm">
                  {t('notifications.emptyDescription')}
                </CardDescription>
                <Button className="mt-4 sm:mt-6 h-8 sm:h-9 lg:h-10 text-xs sm:text-sm" onClick={() => navigate('/')}>
                  {t('notifications.browseArticles')}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

interface NotificationRowProps {
  notification: Notification & { message?: string; isUnread?: boolean }
  onMarkRead: (id: string) => void
}

function getNotificationSourceTitle(notification: NotificationRowProps['notification']): string | undefined {
  return notification.article?.title ?? notification.post?.title ?? notification.discussion?.title
}

function truncateTitle(title: string, maxLength: number = 60): string {
  if (title.length <= maxLength) return title
  return title.slice(0, maxLength) + '...'
}

const NotificationRow = memo(function NotificationRow({ notification, onMarkRead }: NotificationRowProps) {
  const { t } = useTranslation()
  const Icon = getNotificationIcon(notification.type)
  const navigate = useNavigate()
  const isSystemAnnouncement = notification.type === 'system_announcement'
  const isUnread = notification.isUnread ?? !notification.isRead
  const sourceTitle = getNotificationSourceTitle(notification)

  const handleActivate = useCallback(() => {
    if (isUnread) {
      onMarkRead(notification.id)
    }
    const path = getNotificationNavigationPath(notification)
    navigate(path)
  }, [isUnread, navigate, notification, onMarkRead])

  return (
    <div className="flex w-full items-stretch gap-2">
      <Card
        role="button"
        tabIndex={0}
        onClick={handleActivate}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            handleActivate()
          }
        }}
        className="relative flex-1 min-w-0 overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-colors hover:bg-surface-hover/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <CardContent className="relative flex flex-col p-0 px-[var(--card-padding-inline)] py-[var(--card-padding-block)]">
          <header className="flex items-start gap-3">
            {isSystemAnnouncement ? (
              <Avatar className="h-10 w-10 shrink-0 rounded-[var(--radius-md)] border border-border/60">
                <AvatarImage src="/aetheris_app_logo.png" alt="Aetheris" />
                <AvatarFallback className="bg-primary/10 text-primary rounded-[var(--radius-md)]">
                  <Megaphone className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
            ) : (
              <Avatar className="h-10 w-10 shrink-0 rounded-[var(--radius-md)] border border-border/60">
                <AvatarImage src={notification.actor.avatar || undefined} alt={notification.actor.username} className="rounded-[var(--radius-md)]" />
                <AvatarFallback className="bg-primary/10 text-primary rounded-[var(--radius-md)]">
                  <Icon className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
            )}
            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
              {/* Line 1: name + badges + relative time */}
              <div className="flex items-center gap-x-1.5 gap-y-0.5 min-w-0">
                <span
                  className={cn(
                    'text-xs sm:text-sm truncate min-w-0',
                    isUnread ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'
                  )}
                >
                  {isSystemAnnouncement ? 'Aetheris' : notification.actor.username}
                </span>
                {isSystemAnnouncement && (
                  <Badge variant="outline" className="text-[10px] sm:text-xs px-1 py-0 h-3.5 sm:h-4 border-primary/30 text-primary shrink-0">
                    {t('notifications.platform') || 'Платформа'}
                  </Badge>
                )}
                {!isSystemAnnouncement && notification.realmSlug && (
                  <Badge
                    variant="outline"
                    className="text-[10px] sm:text-xs px-1 py-0 h-3.5 sm:h-4 border-border/50 text-muted-foreground shrink-0"
                    aria-label={t(`realms.${notification.realmSlug}`)}
                  >
                    {t(`realms.${notification.realmSlug}`)}
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground shrink-0 ml-auto">
                  {timeAgo(notification.createdAt, t)}
                </span>
              </div>
              {/* Line 2: action text + «Title» (single line, truncate) */}
              <div className="text-sm text-muted-foreground truncate min-w-0">
                {notification.message}
                {sourceTitle && (
                  <span className="ml-1 font-medium text-foreground/90">
                    «{truncateTitle(sourceTitle, 40)}»
                  </span>
                )}
              </div>
            </div>
          </header>
        </CardContent>
      </Card>
    </div>
  )
})
