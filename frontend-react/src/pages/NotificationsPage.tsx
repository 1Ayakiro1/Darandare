import { useMemo, useCallback, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, CircleNotch, CaretDown } from '@phosphor-icons/react'
import { Card, CardContent } from '@/components/ui/card'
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
import { getNotificationAds, recordAdImpression } from '@/api/ads'
import type { FeedAd } from '@/types/ad'
import type { GetNotificationsOptions } from '@/api/notifications'
import { logger } from '@/lib/logger'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { useAuthStore } from '@/stores/authStore'
import {
  formatNotificationMessage,
  getNotificationCategory,
  getNotificationNavigationPath,
  formatNotificationDateKey,
} from '@/lib/notifications'
import { NotificationCard } from '@/components/notification-card'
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

type EnrichedNotification = Omit<Notification, 'category'> & {
  message: string
  category: 'today' | 'yesterday' | string
}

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

  const statusFilter: NotificationStatusFilter = 
  filterParam && VALID_STATUS_VALUES.has(filterParam as NotificationStatusFilter)
    ? (filterParam as NotificationStatusFilter)
    : 'all'

  // Отладка: следим за изменениями фильтра
  useEffect(() => {
    console.log('Status filter changed:', { filterParam, statusFilter })
  }, [filterParam, statusFilter])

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

  // Fetch notification-type ad campaigns
  const { data: adNotifications = [] } = useQuery({
    queryKey: ['notification-ads'],
    queryFn: () => getNotificationAds(5),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: isAuthenticated,
  })

  // Merge ad notifications into regular notifications
  const mergedNotifications = useMemo(() => {
    const adNotifs: Notification[] = adNotifications.map((ad: FeedAd) => ({
      id: `ad-${ad.id}`,
      type: 'ad' as NotificationType,
      realmId: null,
      realmSlug: null,
      actor: { id: ad.id, username: ad.advertiserName, avatar: ad.imageUrl || undefined },
      isRead: true,
      readAt: null,
      metadata: {
        ad_title: ad.title,
        advertiser_name: ad.advertiserName,
        link_url: ad.linkUrl,
        ad_content: ad.content,
        ad_image_url: ad.imageUrl,
        ad_banner_size: ad.bannerSize,
      },
      createdAt: new Date().toISOString(),
    }))
    // Insert ads at the top, interleaved (1st ad after 2nd notification, etc.)
    const result: Notification[] = []
    let adIdx = 0
    for (let i = 0; i < notifications.length; i++) {
      result.push(notifications[i])
      if (i === 1 && adIdx < adNotifs.length) {
        result.push(adNotifs[adIdx++])
      }
    }
    // Add remaining ads at the end
    while (adIdx < adNotifs.length) {
      result.push(adNotifs[adIdx++])
    }
    return result
  }, [notifications, adNotifications])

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
    const byStatus = filterNotificationsByStatus(mergedNotifications, statusFilter)
    return filterNotificationsByUiCategory(byStatus, selectedCategory)
  }, [mergedNotifications, statusFilter, selectedCategory])

  const categoryCounts = useMemo(
    () => countByUiCategory(mergedNotifications, statusFilter),
    [mergedNotifications, statusFilter]
  )

  // Add computed fields to notifications (category = 'today' | 'yesterday' | YYYY-MM-DD)
  const enrichedNotifications = useMemo(() => {
    return filteredNotifications.map((notification) => ({
      ...notification,
      message: formatNotificationMessage(notification, t as (key: string, params?: Record<string, unknown>) => string),
      category: getNotificationCategory(notification.createdAt) as 'today' | 'yesterday' | string,
    }))
  }, [filteredNotifications, t])

  const groupedNotifications = useMemo(() => {
    return enrichedNotifications.reduce<Record<string, EnrichedNotification[]>>(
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

  const handleCategoryChange = useCallback(
    (next: NotificationUiCategory) => {
      if (!VALID_CATEGORY_VALUES.has(next)) return
      setSearchParams((prev) => {
        const nextParams = new URLSearchParams(prev)
        if (next === 'all') {
          nextParams.delete('category')
          nextParams.delete('type')
        } else {
          nextParams.set('category', next)
          nextParams.delete('type')
        }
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
                <CircleNotch size={16} weight="bold" className="animate-spin text-primary" aria-hidden />
              ) : (
                <CaretDown
                  size={14}
                  weight="regular"
                  className="text-primary/80 transition-transform duration-200 ease-out"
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
          <div className="space-y-6 sm:space-y-8 lg:space-y-10">
            
            {/* Category tabs */}
            {showCategoryTabs && (
              <div className="relative -mx-2 px-2 sm:mx-0 sm:px-0">
                <div
                  className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide"
                  role="tablist"
                  aria-label={t('notifications.filterByCategory')}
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
                          : 'bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground'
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
                      <NotificationCard
                        key={notification.id}
                        notification={notification as Notification}
                        onActivate={() => {
                          if (!notification.isRead) {
                            handleMarkRead(notification.id)
                          }
                          // Ad notifications: open link in new tab + record click
                          if (notification.type === 'ad') {
                            const adId = notification.id.replace('ad-', '')
                            const linkUrl = notification.metadata?.link_url as string
                            recordAdImpression(adId, 'notification', true).catch(() => {})
                            if (linkUrl) {
                              window.open(linkUrl, '_blank', 'noopener,noreferrer')
                            }
                            return
                          }
                          const navigationPath = getNotificationNavigationPath(notification as Notification)
                          console.log('Notification clicked:', {
                            type: notification.type,
                            id: notification.id,
                            navigationPath,
                            articleId: notification.article?.id,
                            commentId: notification.comment?.id,
                            postId: notification.post?.id,
                            discussionId: notification.discussion?.id,
                            actorId: notification.actor?.id,
                            realmSlug: notification.realmSlug
                          })
                          navigate(navigationPath)
                        }}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {enrichedNotifications.length === 0 && (
            <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
              <CardContent className="flex flex-row items-center gap-3 p-0 px-[var(--card-padding-inline)] py-[var(--card-padding-block)]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border/60 bg-muted/40">
                  <Bell size={16} weight="regular" className="text-muted-foreground" />
                </div>
                <p className="text-xs sm:text-sm font-medium text-foreground min-w-0 flex-1">
                  {t('notifications.noNotifications')}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

