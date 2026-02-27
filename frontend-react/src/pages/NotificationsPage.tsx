import { useMemo, useCallback, useEffect, useRef, memo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Check,
  Eye,
  Loader2,
  ArrowDown,
  Megaphone,
  Trash2,
  ChevronDown,
  MoreHorizontal,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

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
import { useAppShell } from '@/components/app-shell/AppShellContext'
import type { NotificationCategory, Notification, NotificationType } from '@/types/notification'
import { NOTIFICATION_TYPES } from '@/types/notification'
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead, deleteNotification } from '@/api/notifications'
import type { GetNotificationsOptions } from '@/api/notifications'
import { toast } from 'sonner'
import { logger } from '@/lib/logger'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import {
  getNotificationIcon,
  formatNotificationMessage,
  getNotificationCategory,
  getNotificationNavigationPath,
  getNotificationActionLabelKey,
} from '@/lib/notifications'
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
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  /** Same as app shell: show category tabs when bottom bar is visible / left nav is drawer (TABLET_BREAKPOINT). */
  const showCategoryTabs = useMediaQuery(TABLET_BREAKPOINT)
  const { setRightActions } = useAppShell()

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

  // Fetch notifications (filtered by URL)
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: listKey,
    queryFn: () => getNotifications(0, 100, apiOptions),
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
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

  const deleteMutation = useMutation({
    mutationFn: deleteNotification,
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationsPrefix() })
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationsUnreadCount() })
      const previousList = queryClient.getQueryData<Notification[]>(listKey)
      const previousCount = queryClient.getQueryData<number>(queryKeys.notificationsUnreadCount())
      const removed = previousList?.find((n) => n.id === notificationId)
      if (previousList) {
        queryClient.setQueryData<Notification[]>(
          listKey,
          previousList.filter((n) => n.id !== notificationId)
        )
      }
      if (previousCount !== undefined && removed && !removed.isRead) {
        queryClient.setQueryData<number>(
          queryKeys.notificationsUnreadCount(),
          Math.max(0, previousCount - 1)
        )
      }
      return { previousList, previousCount }
    },
    onError: (err, _id, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(listKey, context.previousList)
      }
      if (context?.previousCount !== undefined) {
        queryClient.setQueryData(queryKeys.notificationsUnreadCount(), context.previousCount)
      }
      toast.error(err instanceof Error ? err.message : t('common.error'))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationsPrefix() })
    },
  })

  const handleDelete = useCallback(
    (id: string) => {
      deleteMutation.mutate(id)
    },
    [deleteMutation]
  )

  const categoryLabels: Record<NotificationCategory, string> = {
    today: t('notifications.groups.today'),
    'this-week': t('notifications.groups.thisWeek'),
    earlier: t('notifications.groups.earlier'),
  }

  const filteredNotifications = useMemo(() => {
    const byStatus = filterNotificationsByStatus(notifications, statusFilter)
    return filterNotificationsByUiCategory(byStatus, selectedCategory)
  }, [notifications, statusFilter, selectedCategory])

  const categoryCounts = useMemo(
    () => countByUiCategory(notifications, statusFilter),
    [notifications, statusFilter]
  )

  // Add computed fields to notifications
  const enrichedNotifications = useMemo(() => {
    return filteredNotifications.map((notification) => ({
      ...notification,
      message: formatNotificationMessage(notification, t),
      category: getNotificationCategory(notification.createdAt),
      isUnread: !notification.isRead,
    }))
  }, [filteredNotifications, t])

  const groupedNotifications = useMemo(() => {
    return enrichedNotifications.reduce<Record<NotificationCategory, Notification[]>>(
      (acc, notification) => {
        const category = notification.category || 'earlier'
        acc[category] = acc[category] || []
        acc[category].push(notification)
        return acc
      },
      {
        today: [],
        'this-week': [],
        earlier: [],
      }
    )
  }, [enrichedNotifications])

  const handleMarkRead = useCallback(
    (id: string) => {
      markAsReadMutation.mutate(id)
    },
    [markAsReadMutation]
  )

  const markAllAsReadMutateRef = useRef(markAllAsReadMutation.mutate)
  markAllAsReadMutateRef.current = markAllAsReadMutation.mutate
  const handleMarkAllAsRead = useCallback(() => {
    markAllAsReadMutateRef.current()
  }, [])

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

  const handleOpenSettings = useCallback(() => {
    navigate('/community/settings/notifications')
  }, [navigate])

  // Keep deps without `t` to avoid infinite loop: setRightActions(topBarActions) triggers context
  // re-render; if topBarActions is recreated every time (e.g. unstable t()), the effect runs again.
  const topBarActions = useMemo(
    () => (
      <div className="flex items-center gap-2 sm:gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm inline-flex items-center gap-1 sm:gap-1.5"
              aria-label={t('notifications.filters.status') || t('notifications.filters.all')}
            >
              <span className="truncate">
                {t(
                  STATUS_OPTIONS.find((o) => o.value === statusFilter)?.translationKey ??
                    'notifications.filters.all'
                )}
              </span>
              <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">
              {t('notifications.filters.status')}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={statusFilter}
              onValueChange={(value) => handleStatusChange(value as NotificationStatusFilter)}
            >
              {STATUS_OPTIONS.map((option) => (
                <DropdownMenuRadioItem key={option.value} value={option.value}>
                  {t(option.translationKey)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 sm:h-9 sm:w-9"
              aria-label={t('notifications.menu.title') || t('common.moreOptions')}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuLabel className="text-xs">
              {t('notifications.menu.title')}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleOpenSettings}>
              {t('notifications.menu.settings')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleMarkAllAsRead}
              disabled={markAllAsReadMutation.isPending || unreadCount === 0}
            >
              {t('notifications.menu.markAllAsRead')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
    [
      handleMarkAllAsRead,
      handleOpenSettings,
      handleStatusChange,
      markAllAsReadMutation.isPending,
      statusFilter,
      unreadCount,
    ]
  )

  useEffect(() => {
    setRightActions(topBarActions)
    return () => setRightActions(null)
  }, [setRightActions, topBarActions])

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

          {(['today', 'this-week', 'earlier'] as NotificationCategory[]).map((category) => {
            const notifications = groupedNotifications[category]
            if (!notifications || notifications.length === 0) {
              return null
            }

            return (
              <div key={category} className="space-y-2">
                <div className="flex items-center gap-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:text-sm">
                    {categoryLabels[category]}
                  </h2>
                  <Separator className="flex-1" />
                </div>
                <div className={FEED_CARD_GAP_CLASS}>
                  {notifications.map((notification) => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      onMarkRead={handleMarkRead}
                      onDelete={handleDelete}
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
  onDelete: (id: string) => void
}

const NotificationRow = memo(function NotificationRow({ notification, onMarkRead, onDelete }: NotificationRowProps) {
  const { t } = useTranslation()
  const Icon = getNotificationIcon(notification.type)
  const navigate = useNavigate()
  const isSystemAnnouncement = notification.type === 'system_announcement'
  const handleMarkRead = useCallback(() => {
    if (notification.isRead) return
    onMarkRead(notification.id)
  }, [notification.id, notification.isRead, onMarkRead])

  const handleView = useCallback(() => {
    if (!notification.isRead) {
      onMarkRead(notification.id)
    }
    const path = getNotificationNavigationPath(notification)
    navigate(path)
  }, [notification, navigate, onMarkRead])

  // Функция для обрезки названия статьи
  const truncateTitle = (title: string, maxLength: number = 60) => {
    if (title.length <= maxLength) return title
    return title.slice(0, maxLength) + '...'
  }

  // Определяем, нужно ли показывать название статьи сразу после сообщения
  const shouldShowArticleTitleInline = ['comment', 'comment_reply', 'article_like', 'article_published'].includes(notification.type)

  return (
    <div className="flex w-full items-stretch gap-2">
      <Card
        className={cn(
          'relative flex-1 min-w-0 overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-colors hover:bg-surface-hover/50',
          !notification.isRead && 'border border-primary/60 bg-primary/5 hover:bg-primary/5',
          notification.isRead && 'opacity-75'
        )}
      >
        <CardContent
          className="relative flex flex-col p-0 px-[var(--card-padding-inline)] py-[var(--card-padding-block)] pr-[calc(var(--card-padding-inline)+7.5rem)]"
        >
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
            <div className="min-w-0 flex-1 space-y-[var(--card-section-gap)]">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="text-xs sm:text-sm font-semibold text-foreground">
                  {isSystemAnnouncement ? 'Aetheris' : notification.actor.username}
                </span>
                {isSystemAnnouncement && (
                  <Badge variant="outline" className="text-[10px] sm:text-xs px-1 py-0 h-3.5 sm:h-4 border-primary/30 text-primary">
                    {t('notifications.platform') || 'Платформа'}
                  </Badge>
                )}
                {!isSystemAnnouncement && notification.realmSlug && (
                  <Badge
                    variant="outline"
                    className="text-[10px] sm:text-xs px-1 py-0 h-3.5 sm:h-4 border-border/50 text-muted-foreground"
                    aria-label={t(`realms.${notification.realmSlug}`)}
                  >
                    {t(`realms.${notification.realmSlug}`)}
                  </Badge>
                )}
                <span className="text-[10px] sm:text-xs text-muted-foreground/60">·</span>
                <span className="text-[10px] sm:text-xs text-muted-foreground/60">
                  {new Date(notification.createdAt).toLocaleString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </div>
              <div className="text-xs sm:text-sm text-muted-foreground leading-relaxed break-words">
                {notification.message}
                {shouldShowArticleTitleInline && notification.article?.title && (
                  <span className="ml-1 sm:ml-1.5 font-medium text-foreground/90">
                    "{truncateTitle(notification.article.title, 40)}"
                  </span>
                )}
              </div>
              {notification.comment?.text && (
                <div className="mt-[var(--card-section-gap)] rounded-[var(--radius-sm)] bg-muted/40 px-2 py-1.5">
                  <p className="text-[10px] sm:text-xs leading-relaxed text-muted-foreground line-clamp-2 break-words">
                    {notification.comment.text}
                  </p>
                </div>
              )}
            </div>
          </header>
        </CardContent>

        <div
          className="absolute top-[var(--card-padding-block)] right-[var(--card-padding-inline)] flex items-center gap-1"
        >
          <Button
            variant="ghost"
            size="sm"
            className="h-8 min-w-[44px] gap-1.5 rounded-[var(--radius-md)] text-xs"
            onClick={handleView}
            aria-label={t(getNotificationActionLabelKey(notification.type))}
          >
            <Eye className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">{t(getNotificationActionLabelKey(notification.type))}</span>
          </Button>
          <Button
            variant={!notification.isRead ? 'default' : 'outline'}
            size="icon"
            className="h-8 w-8 min-w-[44px] min-h-[44px] rounded-[var(--radius-md)]"
            onClick={handleMarkRead}
            disabled={notification.isRead}
            aria-label={!notification.isRead ? t('notifications.markAsRead') : t('notifications.alreadyRead')}
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 min-w-[44px] min-h-[44px] rounded-[var(--radius-md)] text-muted-foreground hover:text-destructive"
            onClick={() => onDelete(notification.id)}
            aria-label={t('notifications.action.delete')}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  )
})
