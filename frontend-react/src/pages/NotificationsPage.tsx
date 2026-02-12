import { useMemo, useCallback, memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Bell,
  MessageCircle,
  Heart,
  Users,
  Check,
  FileText,
  Eye,
  Loader2,
  ArrowDown,
  Megaphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

import { AccountSheet } from '@/components/AccountSheet'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { usePullToRefresh, PULL_THRESHOLD } from '@/hooks/usePullToRefresh'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import type { NotificationCategory, NotificationType, Notification } from '@/types/notification'
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '@/api/notifications'
import { logger } from '@/lib/logger'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { RateLimitError } from '@/lib/errors'
import { useToast } from '@/components/ui/use-toast'

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'comment':
    case 'comment_reply':
      return MessageCircle
    case 'article_like':
    case 'comment_like':
      return Heart
    case 'follow':
      return Users
    case 'article_published':
      return FileText
    case 'system_announcement':
      return Megaphone
    default:
      return Bell
  }
}

function formatNotificationMessage(notification: Notification, t: (key: string, params?: Record<string, any>) => string): string {
  const actorName = notification.actor.username
  const threshold = notification.metadata?.threshold

  switch (notification.type) {
    case 'comment':
      return t('notifications.messages.comment', { actor: actorName }) || `${actorName} прокомментировал вашу статью`
    case 'comment_reply':
      return t('notifications.messages.commentReply', { actor: actorName }) || `${actorName} ответил на ваш комментарий`
    case 'follow':
      return t('notifications.messages.follow', { actor: actorName }) || `${actorName} подписался на вас`
    case 'article_published':
      return t('notifications.messages.articlePublished', { actor: actorName }) || `${actorName} опубликовал новую статью`
    case 'article_like':
      if (!threshold || threshold === 1) {
        return t('notifications.messages.articleLikeFirst', { actor: actorName }) || `${actorName} лайкнул вашу статью`
      }
      return t('notifications.messages.articleLikeThreshold', { threshold }) || `Ваша статья набрала ${threshold} лайков`
    case 'comment_like':
      if (!threshold || threshold === 1) {
        return t('notifications.messages.commentLikeFirst', { actor: actorName }) || `${actorName} лайкнул ваш комментарий`
      }
      return t('notifications.messages.commentLikeThreshold', { threshold }) || `Ваш комментарий набрал ${threshold} лайков`
    case 'system_announcement': {
      const title = notification.metadata?.title || ''
      const message = notification.metadata?.message || ''
      return title ? `${title}${message ? ` — ${message}` : ''}` : (message || t('notifications.messages.systemAnnouncement') || 'Объявление от платформы')
    }
    default:
      return t('notifications.messages.unknown') || 'Новое уведомление'
  }
}

function getNotificationCategory(createdAt: string): NotificationCategory {
  const now = new Date()
  const notificationDate = new Date(createdAt)
  const diffMs = now.getTime() - notificationDate.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)

  if (diffDays < 1) {
    return 'today'
  } else if (diffDays < 7) {
    return 'this-week'
  } else {
    return 'earlier'
  }
}

function getNotificationNavigationPath(notification: Notification): string {
  switch (notification.type) {
    case 'comment':
    case 'comment_reply':
      // Для комментариев переходим к конкретному комментарию
      if (notification.article?.id && notification.comment?.id) {
        return `/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) {
        return `/community/articles/${notification.article.id}`
      }
      return '/'
    case 'article_like':
    case 'article_published':
      if (notification.article?.id) {
        return `/community/articles/${notification.article.id}`
      }
      return '/'
    case 'comment_like':
      // Для лайков комментариев переходим к конкретному комментарию
      if (notification.article?.id && notification.comment?.id) {
        return `/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) {
        return `/community/articles/${notification.article.id}`
      }
      return '/'
    case 'follow':
      if (notification.actor?.id) {
        return `/profile/${notification.actor.id}`
      }
      return '/'
    case 'system_announcement':
      return '/notifications'
    default:
      return '/'
  }
}

export default function NotificationsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  const handlePullToRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }, [queryClient])
  const { pullDistance, isRefreshing } = usePullToRefresh({
    onRefresh: handlePullToRefresh,
    enabled: isMobile,
  })

  // Helper функция для обработки RateLimitError
  const handleRateLimitError = (error: any) => {
    if (error instanceof RateLimitError) {
      const waitTime = error.waitTime
      if (waitTime > 0) {
        toast({
          title: t('common.rateLimitExceeded') || 'Слишком много запросов',
          description: waitTime === 1
            ? t('common.waitOneSecond') || 'Подождите 1 секунду перед следующим действием'
            : t('common.waitSeconds', { seconds: waitTime }) || `Подождите ${waitTime} секунд перед следующим действием`,
          variant: 'destructive',
          dedupeKey: 'rate-limit', // Дедупликация для rate limit тостов
        })
      } else {
        toast({
          title: t('common.rateLimitExceeded') || 'Слишком много запросов',
          description: t('common.waitAMoment') || 'Вы слишком часто отправляете запросы. Подождите немного.',
          variant: 'destructive',
          dedupeKey: 'rate-limit', // Дедупликация для rate limit тостов
        })
      }
      return true
    }
    return false
  }

  // Fetch notifications
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => getNotifications(0, 100),
    staleTime: 5_000, // 5 секунд — данные считаются свежими, затем могут быть обновлены
    gcTime: 30 * 60 * 1000, // 30 минут — время хранения в кэше
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  })

  // Fetch unread count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unreadCount'],
    queryFn: getUnreadCount,
    staleTime: 5_000, // 5 секунд — счётчик должен обновляться часто
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  })

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: markAsRead,
    onMutate: async (notificationId) => {
      // Отменяем ВСЕ исходящие запросы, чтобы они не перезаписали оптимистичное обновление
      await queryClient.cancelQueries({ queryKey: ['notifications'] })
      await queryClient.cancelQueries({ queryKey: ['notifications', 'unreadCount'] })
      
      // Сохраняем предыдущее значение для отката
      const previousNotifications = queryClient.getQueryData<Notification[]>(['notifications'])
      const previousUnreadCount = queryClient.getQueryData<number>(['notifications', 'unreadCount'])
      
      // Оптимистично обновляем уведомление
      if (previousNotifications) {
        const readAt = new Date().toISOString()
        queryClient.setQueryData<Notification[]>(['notifications'], (old) =>
          old?.map((n) =>
            n.id === notificationId ? { ...n, isRead: true, readAt } : n
          )
        , {
          // Помечаем данные как свежие, чтобы предотвратить автоматический refetch
          updatedAt: Date.now(),
        })
      }
      
      // Оптимистично обновляем счетчик
      if (previousUnreadCount !== undefined) {
        queryClient.setQueryData<number>(['notifications', 'unreadCount'], (old) => {
          if (old === undefined) return 0
          return Math.max(0, old - 1)
        }, {
          updatedAt: Date.now(),
        })
      }
      
      return { previousNotifications, previousUnreadCount }
    },
    onError: (err, _notificationId, context) => {
      if (handleRateLimitError(err)) {
        // Откатываем изменения при rate limit ошибке
        if (context?.previousNotifications) {
          queryClient.setQueryData(['notifications'], context.previousNotifications)
        }
        if (context?.previousUnreadCount !== undefined) {
          queryClient.setQueryData(['notifications', 'unreadCount'], context.previousUnreadCount)
        }
        return
      }
      logger.error('[NotificationsPage] markAsRead onError:', err)
      // Откатываем изменения при ошибке
      if (context?.previousNotifications) {
        queryClient.setQueryData(['notifications'], context.previousNotifications)
      }
      if (context?.previousUnreadCount !== undefined) {
        queryClient.setQueryData(['notifications', 'unreadCount'], context.previousUnreadCount)
      }
    },
    onSuccess: (updatedNotification, notificationId) => {
      logger.debug('[NotificationsPage] markAsRead onSuccess:', {
        notificationId,
        updatedNotification,
      })
      
      // Обновляем данные уведомления из ответа сервера
      // Это гарантирует, что данные синхронизированы с БД
      queryClient.setQueryData<Notification[]>(['notifications'], (old) => {
        if (!old) {
          logger.warn('[NotificationsPage] No old notifications data to update')
          return old
        }
        const updated = old.map((n) =>
          n.id === notificationId
            ? {
                ...n,
                isRead: updatedNotification.isRead,
                readAt: updatedNotification.readAt,
              }
            : n
        )
        logger.debug('[NotificationsPage] Updated notifications in cache:', {
          before: old.find((n) => n.id === notificationId),
          after: updated.find((n) => n.id === notificationId),
        })
        return updated
      }, {
        // Помечаем данные как свежие, чтобы предотвратить автоматический refetch
        updatedAt: Date.now(),
      })
      
      // Обновляем счетчик непрочитанных
      queryClient.setQueryData<number>(['notifications', 'unreadCount'], (old) => {
        if (old === undefined) return 0
        const newCount = Math.max(0, old - 1)
        logger.debug('[NotificationsPage] Updated unread count:', { old, new: newCount })
        return newCount
      }, {
        // Помечаем данные как свежие, чтобы предотвратить автоматический refetch
        updatedAt: Date.now(),
      })
    },
  })

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: markAllAsRead,
    onMutate: async () => {
      // Отменяем исходящие запросы
      await queryClient.cancelQueries({ queryKey: ['notifications'] })
      
      // Сохраняем предыдущее значение для отката
      const previousNotifications = queryClient.getQueryData<Notification[]>(['notifications'])
      
      // Оптимистично обновляем все уведомления
      if (previousNotifications) {
        const now = new Date().toISOString()
        queryClient.setQueryData<Notification[]>(['notifications'], (old) =>
          old?.map((n) => ({ ...n, isRead: true, readAt: now }))
        )
      }
      
      return { previousNotifications }
    },
    onError: (err, _variables, context) => {
      if (handleRateLimitError(err)) {
        // Откатываем изменения при rate limit ошибке
        if (context?.previousNotifications) {
          queryClient.setQueryData(['notifications'], context.previousNotifications)
        }
        return
      }
      // Откатываем изменения при ошибке
      if (context?.previousNotifications) {
        queryClient.setQueryData(['notifications'], context.previousNotifications)
      }
    },
    onSuccess: () => {
      // После пометки всех как прочитанных обновляем счетчик
      queryClient.setQueryData<number>(['notifications', 'unreadCount'], 0)
      // Оптимистичное обновление уже обновило все уведомления в списке
    },
  })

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
        <header className="fixed top-0 left-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(-1)}
                className="gap-1 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">{t('notifications.back')}</span>
              </Button>
              <Separator orientation="vertical" className="h-4 sm:h-6 hidden sm:block" />
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-semibold truncate">{t('notifications.title')}</h1>
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
  
              <AccountSheet />
            </div>
          </div>
        </header>
        <div className="h-14 sm:h-16" />
        <div className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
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
      <header className="fixed top-0 left-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="gap-1 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">{t('notifications.back')}</span>
            </Button>
            <Separator orientation="vertical" className="h-4 sm:h-6 hidden sm:block" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-semibold truncate">{t('notifications.title')}</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {t('notifications.description')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="gap-1 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0 || markAllAsReadMutation.isPending}
            >
              <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">{t('notifications.markAllAsRead')}</span>
            </Button>

            <AccountSheet />
          </div>
        </div>
      </header>
      <div className="h-14 sm:h-16" />

      <main id="main" className="container py-4 sm:py-6 pt-4 sm:pt-6 px-4 sm:px-6">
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
              <Badge variant={unreadCount > 0 ? 'default' : 'secondary'} className="rounded-[var(--radius-sm)] shrink-0 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 h-5 sm:h-6">
                {unreadCount > 0 ? t('notifications.new', { count: unreadCount }) : t('notifications.zeroNew')}
              </Badge>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5 sm:gap-2 md:gap-3 text-xs p-3 sm:p-4 md:p-6 pt-0">
              <Badge variant="secondary" className="rounded-[var(--radius-sm)] px-1.5 sm:px-2 md:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs">
                {t('notifications.categories.comments')}
              </Badge>
              <Badge variant="secondary" className="rounded-[var(--radius-sm)] px-1.5 sm:px-2 md:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs">
                {t('notifications.categories.reactions')}
              </Badge>
              <Badge variant="secondary" className="rounded-[var(--radius-sm)] px-1.5 sm:px-2 md:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs">
                {t('notifications.categories.editorial')}
              </Badge>
              <Badge variant="secondary" className="rounded-[var(--radius-sm)] px-1.5 sm:px-2 md:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs">
                {t('notifications.categories.followers')}
              </Badge>
            </CardContent>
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
                  {t('notifications.noNotificationsDescription')}
                </CardDescription>
                <Button className="mt-4 sm:mt-6 h-8 sm:h-9 md:h-10 text-xs sm:text-sm" onClick={() => navigate('/')}>
                  {t('notifications.browseArticles')}
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
      </main>
    </div>
  )
}

interface NotificationRowProps {
  notification: Notification & { message?: string; isUnread?: boolean }
  onMarkRead: (id: string) => void
}

const NotificationRow = memo(function NotificationRow({ notification, onMarkRead }: NotificationRowProps) {
  const { t } = useTranslation()
  const Icon = getNotificationIcon(notification.type)
  const navigate = useNavigate()
  const isSystemAnnouncement = notification.type === 'system_announcement'
  const handleMarkRead = useCallback(() => {
    if (notification.isRead) return
    onMarkRead(notification.id)
  }, [notification.id, notification.isRead, onMarkRead])

  const handleView = useCallback(() => {
    // Помечаем уведомление как прочитанное при переходе
    if (!notification.isRead) {
      onMarkRead(notification.id)
    }
    const path = getNotificationNavigationPath(notification)
    
    // Если путь содержит хеш (для комментариев), используем специальную навигацию
    if (path.includes('#')) {
      const [basePath, hash] = path.split('#')
      navigate(basePath)
      // Прокручиваем к комментарию после загрузки страницы
      const scrollToComment = () => {
        const element = document.getElementById(hash)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' })
          // Подсвечиваем комментарий на короткое время
          element.classList.add('highlight-comment')
          setTimeout(() => {
            element.classList.remove('highlight-comment')
          }, 2000)
          return true
        }
        return false
      }
      
      // Пробуем сразу, если страница уже загружена
      setTimeout(() => {
        if (!scrollToComment()) {
          // Если элемент еще не загружен, ждем еще немного
          setTimeout(() => {
            scrollToComment()
          }, 1000)
        }
      }, 500)
    } else {
      navigate(path)
    }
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

      {/* Кнопки в правом верхнем углу */}
      <div className="absolute top-1.5 sm:top-2 md:top-3 right-1.5 sm:right-2 md:right-3 flex items-center gap-0.5 sm:gap-1 md:gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="text-[10px] sm:text-xs h-6 sm:h-7 px-1 sm:px-1.5 md:px-2 gap-0.5 sm:gap-1"
          onClick={handleView}
        >
          <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          <span className="hidden sm:inline">{t('notifications.view')}</span>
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
      </div>
    </Card>
  )
})
