import { useMemo, useCallback, memo } from 'react'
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
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

import { cn } from '@/lib/utils'
import { COMMUNITY_PAGE_CONTENT_CLASS, MOBILE_BREAKPOINT } from '@/lib/constants'
import { useTranslation } from '@/hooks/useTranslation'
import { usePullToRefresh, PULL_THRESHOLD } from '@/hooks/usePullToRefresh'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { NotificationCategory, Notification, NotificationType } from '@/types/notification'
import { NOTIFICATION_TYPES } from '@/types/notification'
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead, deleteNotification } from '@/api/notifications'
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

export default function NotificationsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)

  const listFilter = useMemo((): NotificationsListFilter => {
    const filterParam = searchParams.get('filter')
    const typeParam = searchParams.get('type')
    const filter = filterParam === 'unread' ? 'unread' : undefined
    const type =
      typeParam && (NOTIFICATION_TYPES as readonly string[]).includes(typeParam)
        ? (typeParam as NotificationType)
        : undefined
    if (!filter && !type) return {}
    return { filter, type }
  }, [searchParams])

  const listKey = queryKeys.notificationsList(listFilter)
  const apiOptions = useMemo(
    () => ({
      isRead: listFilter.filter === 'unread' ? false : undefined,
      type: listFilter.type,
    }),
    [listFilter.filter, listFilter.type]
  )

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

  // Add computed fields to notifications
  const enrichedNotifications = useMemo(() => {
    return notifications.map((notification) => ({
      ...notification,
      message: formatNotificationMessage(notification, t),
      category: getNotificationCategory(notification.createdAt),
      isUnread: !notification.isRead,
    }))
  }, [notifications, t])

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

  const handleMarkAllAsRead = useCallback(() => {
    markAllAsReadMutation.mutate()
  }, [markAllAsReadMutation])

  if (isLoading) {
    return (
      <div className="min-h-screen app-surface">
        <div className={COMMUNITY_PAGE_CONTENT_CLASS}>
          <Card>
            <CardContent className="flex items-center justify-center py-8 sm:py-12 md:py-16">
              <p className="text-xs sm:text-sm text-muted-foreground">{t('common.loading') || 'Loading...'}</p>
            </CardContent>
          </Card>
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
        <section className="space-y-3 sm:space-y-4 md:space-y-6">
          <Card className="border-border/60 bg-muted/30">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0 gap-2 sm:gap-0 p-3 sm:p-4 md:p-6">
              <div className="min-w-0 flex-1">
                <CardTitle className="text-xs sm:text-sm md:text-base font-semibold">{t('notifications.inboxOverview')}</CardTitle>
                <CardDescription className="text-[10px] sm:text-xs md:text-sm mt-0.5 sm:mt-1">
                  {unreadCount > 0
                    ? t('notifications.unreadCount', { count: unreadCount })
                    : t('notifications.allCaughtUp')}
                </CardDescription>
              </div>
              {unreadCount > 0 && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                    onClick={handleMarkAllAsRead}
                    disabled={markAllAsReadMutation.isPending}
                  >
                    <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    {t('notifications.markAllAsRead')}
                  </Button>
                  <Badge variant="default" className="rounded-[var(--radius-sm)] shrink-0 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 h-5 sm:h-6">
                    {t('notifications.new', { count: unreadCount })}
                  </Badge>
                </div>
              )}
            </CardHeader>
          </Card>

          {(['today', 'this-week', 'earlier'] as NotificationCategory[]).map((category) => {
            const notifications = groupedNotifications[category]
            if (!notifications || notifications.length === 0) {
              return null
            }

            return (
              <div key={category} className="space-y-2 sm:space-y-3 md:space-y-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  <h2 className="text-[10px] sm:text-xs md:text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    {categoryLabels[category]}
                  </h2>
                  <Separator className="flex-1" />
                </div>
                <div className="space-y-1.5 sm:space-y-2 md:space-y-3">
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
              <CardContent className="flex flex-col items-center justify-center py-8 sm:py-12 md:py-16 text-center px-4">
                <Bell className="mb-3 sm:mb-4 h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />
                <CardTitle className="text-sm sm:text-base md:text-lg">{t('notifications.noNotifications')}</CardTitle>
                <CardDescription className="mt-2 max-w-sm text-xs sm:text-sm">
                  {t('notifications.emptyDescription')}
                </CardDescription>
                <Button className="mt-4 sm:mt-6 h-8 sm:h-9 md:h-10 text-xs sm:text-sm" onClick={() => navigate('/')}>
                  {t('notifications.browseArticles')}
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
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
    <Card
      className={cn(
        'border border-border/60 transition hover:border-primary/50 hover:shadow-sm relative',
        !notification.isRead && 'border-primary/60 bg-primary/5',
        notification.isRead && 'opacity-75'
      )}
    >
      <CardContent className="flex flex-col gap-1.5 sm:gap-2 md:gap-3 px-2.5 sm:px-3 md:px-4 py-2.5 sm:py-3 md:py-4 pr-12 sm:pr-16 md:pr-20">
        <div className="flex flex-1 items-start gap-2 sm:gap-3 md:gap-4">
          {isSystemAnnouncement ? (
            <Avatar className="h-7 w-7 sm:h-8 sm:w-8 md:h-10 md:w-10 shrink-0">
              <AvatarImage src="/aetheris_app_logo.png" alt="Aetheris" />
              <AvatarFallback className="bg-primary/10 text-primary">
                <Megaphone className="h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4" />
              </AvatarFallback>
            </Avatar>
          ) : (
            <Avatar className="h-7 w-7 sm:h-8 sm:w-8 md:h-10 md:w-10 shrink-0">
              <AvatarImage src={notification.actor.avatar || undefined} alt={notification.actor.username} />
              <AvatarFallback className="bg-primary/10 text-primary">
                <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4" />
              </AvatarFallback>
            </Avatar>
          )}
          <div className="space-y-1 sm:space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-1 sm:gap-x-1.5 sm:gap-x-2 gap-y-0.5 sm:gap-y-1">
              <span className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground">
                {isSystemAnnouncement ? 'Aetheris' : notification.actor.username}
              </span>
              {isSystemAnnouncement && (
                <Badge variant="outline" className="text-[8px] sm:text-[10px] px-1 py-0 h-3.5 sm:h-4 border-primary/30 text-primary">
                  {t('notifications.platform') || 'Платформа'}
                </Badge>
              )}
              {!isSystemAnnouncement && notification.realmSlug && (
                <Badge
                  variant="outline"
                  className="text-[8px] sm:text-[10px] px-1 py-0 h-3.5 sm:h-4 border-border/50 text-muted-foreground"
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
            <div className="text-[10px] sm:text-xs md:text-sm text-muted-foreground leading-relaxed break-words">
              {notification.message}
              {shouldShowArticleTitleInline && notification.article?.title && (
                <span className="ml-1 sm:ml-1.5 md:ml-2 font-medium text-foreground/90">
                  "{truncateTitle(notification.article.title, 40)}"
                </span>
              )}
            </div>
            {notification.comment?.text && (
              <div className="mt-1 sm:mt-1.5 md:mt-2 rounded-[var(--radius-sm)] bg-muted/40 px-1.5 sm:px-2 md:px-3 py-1 sm:py-1.5 md:py-2">
                <p className="text-[10px] sm:text-xs md:text-sm leading-relaxed text-muted-foreground line-clamp-2 break-words">
                  {notification.comment.text}
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>

      <div className="absolute top-1.5 sm:top-2 md:top-3 right-1.5 sm:right-2 md:right-3 flex items-center gap-0.5 sm:gap-1 md:gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="text-[10px] sm:text-xs h-6 sm:h-7 px-1 sm:px-1.5 md:px-2 gap-0.5 sm:gap-1"
          onClick={handleView}
          aria-label={t(getNotificationActionLabelKey(notification.type))}
        >
          <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          <span className="hidden sm:inline">{t(getNotificationActionLabelKey(notification.type))}</span>
        </Button>
        <Button
          variant={!notification.isRead ? 'default' : 'outline'}
          size="icon"
          className="h-6 w-6 sm:h-7 sm:w-7"
          onClick={handleMarkRead}
          disabled={notification.isRead}
          aria-label={!notification.isRead ? t('notifications.markAsRead') : t('notifications.alreadyRead')}
        >
          <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 sm:h-7 sm:w-7 text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(notification.id)}
          aria-label={t('notifications.action.delete')}
        >
          <Trash2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        </Button>
      </div>
    </Card>
  )
})
