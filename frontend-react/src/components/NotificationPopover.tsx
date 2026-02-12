import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'motion/react'
import {
  Bell,
  Check,
  ArrowRight,
  MessageCircle,
  Heart,
  Users,
  FileText,
  Loader2,
  Megaphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { useTranslation } from '@/hooks/useTranslation'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
} from '@/api/notifications'
import type { Notification, NotificationType } from '@/types/notification'
import { cn } from '@/lib/utils'

// ─── helpers ──────────────────────────────────────────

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

function formatNotificationMessage(
  notification: Notification,
  t: (key: string, params?: Record<string, unknown>) => string,
): string {
  const actorName = notification.actor.username
  const threshold = notification.metadata?.threshold

  switch (notification.type) {
    case 'comment':
      return t('notifications.messages.comment', { actor: actorName })
    case 'comment_reply':
      return t('notifications.messages.commentReply', { actor: actorName })
    case 'follow':
      return t('notifications.messages.follow', { actor: actorName })
    case 'article_published':
      return t('notifications.messages.articlePublished', { actor: actorName })
    case 'article_like':
      if (!threshold || threshold === 1) {
        return t('notifications.messages.articleLikeFirst', { actor: actorName })
      }
      return t('notifications.messages.articleLikeThreshold', { threshold })
    case 'comment_like':
      if (!threshold || threshold === 1) {
        return t('notifications.messages.commentLikeFirst', { actor: actorName })
      }
      return t('notifications.messages.commentLikeThreshold', { threshold })
    case 'system_announcement': {
      const title = notification.metadata?.title as string || ''
      const message = notification.metadata?.message as string || ''
      return title ? `${title}${message ? ': ' + message : ''}` : (message || t('notifications.messages.systemAnnouncement'))
    }
    default:
      return t('notifications.messages.unknown')
  }
}

function getNotificationNavigationPath(notification: Notification): string {
  switch (notification.type) {
    case 'comment':
    case 'comment_reply':
      if (notification.article?.id && notification.comment?.id) {
        return `/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) return `/community/articles/${notification.article.id}`
      return '/'
    case 'article_like':
    case 'article_published':
      if (notification.article?.id) return `/community/articles/${notification.article.id}`
      return '/'
    case 'comment_like':
      if (notification.article?.id && notification.comment?.id) {
        return `/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) return `/community/articles/${notification.article.id}`
      return '/'
    case 'follow':
      if (notification.actor?.id) return `/profile/${notification.actor.id}`
      return '/'
    case 'system_announcement':
      return '/notifications'
    default:
      return '/'
  }
}

function timeAgo(createdAt: string, t: (key: string, params?: Record<string, unknown>) => string): string {
  const now = Date.now()
  const diff = now - new Date(createdAt).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t('notifications.popover.justNow')
  if (minutes < 60) return t('notifications.popover.minutesAgo', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('notifications.popover.hoursAgo', { count: hours })
  const days = Math.floor(hours / 24)
  return t('notifications.popover.daysAgo', { count: days })
}

// ─── constants ────────────────────────────────────────

const POPOVER_MAX_ITEMS = 8
const PANEL_WIDTH = 380
const PANEL_MAX_HEIGHT = 440

// ─── component ────────────────────────────────────────

export function NotificationPopover() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [isOpen, setIsOpen] = useState(false)
  const [bellPressed, setBellPressed] = useState(false)
  const bellRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [panelPos, setPanelPos] = useState<{ top: number; right: number } | null>(null)

  // ── data ──
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unreadCount'],
    queryFn: getUnreadCount,
    staleTime: 5_000,
    gcTime: 5 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', 'popover'],
    queryFn: () => getNotifications(0, 20),
    staleTime: 10_000,
    enabled: isOpen,
    refetchOnMount: true,
  })

  const unreadNotifications = notifications.filter((n) => !n.isRead).slice(0, POPOVER_MAX_ITEMS)

  // ── mutations ──
  const markAsReadMutation = useMutation({
    mutationFn: markAsRead,
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] })
      const prev = queryClient.getQueryData<Notification[]>(['notifications', 'popover'])
      if (prev) {
        queryClient.setQueryData<Notification[]>(
          ['notifications', 'popover'],
          prev.map((n) => (n.id === notificationId ? { ...n, isRead: true, readAt: new Date().toISOString() } : n)),
        )
      }
      queryClient.setQueryData<number>(['notifications', 'unreadCount'], (old) =>
        Math.max(0, (old ?? 1) - 1),
      )
      return { prev }
    },
    onError: (_err, _id, context) => {
      if (context?.prev) {
        queryClient.setQueryData(['notifications', 'popover'], context.prev)
      }
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unreadCount'] })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  // ── positioning ──
  const updatePosition = useCallback(() => {
    if (!bellRef.current) return
    const rect = bellRef.current.getBoundingClientRect()
    const right = window.innerWidth - rect.right
    setPanelPos({ top: rect.bottom + 8, right: Math.max(right, 12) })
  }, [])

  useEffect(() => {
    if (!isOpen) return
    updatePosition()
    window.addEventListener('resize', updatePosition)
    return () => window.removeEventListener('resize', updatePosition)
  }, [isOpen, updatePosition])

  // ── escape to close ──
  useEffect(() => {
    if (!isOpen) return
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen])

  // ── handlers ──
  const handleBellClick = () => {
    setBellPressed(true)
    updatePosition()
    setIsOpen((prev) => !prev)
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id)
    }
    setIsOpen(false)
    const path = getNotificationNavigationPath(notification)
    if (path.includes('#')) {
      const [basePath] = path.split('#')
      navigate(basePath)
    } else {
      navigate(path)
    }
  }

  const handleViewAll = () => {
    setIsOpen(false)
    navigate('/notifications')
  }

  // ── render ──
  return (
    <>
      {/* Bell button with animation */}
      <button
        ref={bellRef}
        onClick={handleBellClick}
        className={cn(
          'relative hidden lg:inline-flex items-center justify-center h-9 w-9 rounded-[var(--radius-sm)] transition-colors',
          'hover:bg-accent hover:text-accent-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          isOpen && 'bg-accent text-accent-foreground',
        )}
        aria-label={t('accountSheet.notifications')}
        aria-expanded={isOpen}
      >
        <motion.div
          animate={
            bellPressed
              ? { rotate: [0, -15, 12, -8, 5, 0], scale: [1, 1.15, 1] }
              : {}
          }
          transition={{ duration: 0.5, ease: 'easeOut' }}
          onAnimationComplete={() => setBellPressed(false)}
        >
          <Bell className="h-4 w-4" />
        </motion.div>
        {/* Unread dot */}
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background"
            />
          )}
        </AnimatePresence>
      </button>

      {/* Panel (portal) */}
      {createPortal(
        <AnimatePresence>
          {isOpen && panelPos && (
            <>
            {/* Invisible overlay to block interactions with the rest of the page (same as Radix) */}
            <div
              className="fixed inset-0 z-[9998]"
              onClick={() => setIsOpen(false)}
              aria-hidden
            />
            <motion.div
              ref={panelRef}
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'fixed',
                top: panelPos.top,
                right: panelPos.right,
                width: PANEL_WIDTH,
                maxHeight: PANEL_MAX_HEIGHT,
                zIndex: 9999,
              }}
              className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-popover text-popover-foreground shadow-lg"
            >
              {/* Header */}
              <div className="px-3 py-2 font-semibold text-xs uppercase tracking-wide text-muted-foreground">
                {t('notifications.title')}
                {unreadCount > 0 && (
                  <span> · {unreadCount}</span>
                )}
              </div>

              <div className="h-px bg-muted" />

              {/* Notification list */}
              <div className="flex-1 overflow-y-auto overscroll-contain">
                {isLoading ? (
                  <div className="flex items-center justify-center py-10">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : unreadNotifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-10 px-4 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                      <Bell className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {t('notifications.popover.noUnread')}
                    </p>
                  </div>
                ) : (
                  <div className="py-1">
                    {unreadNotifications.map((notification, index) => (
                      <NotificationRow
                        key={notification.id}
                        notification={notification}
                        t={t}
                        onClick={() => handleNotificationClick(notification)}
                        onMarkRead={() => markAsReadMutation.mutate(notification.id)}
                        isLast={index === unreadNotifications.length - 1}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="h-px bg-muted" />

              {/* Footer */}
              <button
                onClick={handleViewAll}
                className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {t('notifications.popover.viewAll')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

// ─── notification row ─────────────────────────────────

interface NotificationRowProps {
  notification: Notification
  t: (key: string, params?: Record<string, unknown>) => string
  onClick: () => void
  onMarkRead: () => void
  isLast: boolean
}

function NotificationRow({ notification, t, onClick, onMarkRead, isLast }: NotificationRowProps) {
  const Icon = getNotificationIcon(notification.type)
  const message = formatNotificationMessage(notification, t)
  const ago = timeAgo(notification.createdAt, t)
  const isSystemAnnouncement = notification.type === 'system_announcement'

  const truncateTitle = (title: string, max = 35) =>
    title.length <= max ? title : title.slice(0, max) + '…'

  const showArticleTitle = ['comment', 'comment_reply', 'article_like', 'article_published'].includes(
    notification.type,
  )

  return (
    <div
      className={cn(
        'group relative flex items-start gap-3 px-4 py-2.5 cursor-pointer transition-colors hover:bg-accent/50',
        !isLast && 'border-b border-border/30',
      )}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      {/* Unread indicator line */}
      <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-primary" />

      {/* Avatar */}
      {isSystemAnnouncement ? (
        <Avatar className="mt-0.5 h-8 w-8 shrink-0">
          <AvatarImage src="/aetheris_app_logo.png" alt="Aetheris" />
          <AvatarFallback className="bg-primary/10 text-primary text-xs">
            <Megaphone className="h-3.5 w-3.5" />
          </AvatarFallback>
        </Avatar>
      ) : (
        <Avatar className="mt-0.5 h-8 w-8 shrink-0">
          <AvatarImage src={notification.actor.avatar || undefined} alt={notification.actor.username} />
          <AvatarFallback className="bg-primary/10 text-primary text-xs">
            <Icon className="h-3.5 w-3.5" />
          </AvatarFallback>
        </Avatar>
      )}

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-0.5">
        <p className="text-[13px] leading-snug text-foreground/90">
          {isSystemAnnouncement ? (
            <>
              <span className="font-semibold">Aetheris</span>
              <span className="ml-1.5 inline-flex items-center rounded-full bg-primary/15 text-primary px-1.5 py-0 text-[9px] font-bold uppercase tracking-wider">
                {t('notifications.official')}
              </span>
              <br />
              <span className="text-foreground/80">{message}</span>
            </>
          ) : (
            <>
              <span className="font-semibold">{notification.actor.username}</span>{' '}
              <span className="text-muted-foreground">
                {message.replace(notification.actor.username, '').trim()}
              </span>
              {showArticleTitle && notification.article?.title && (
                <span className="ml-1 font-medium text-foreground/80">
                  "{truncateTitle(notification.article.title)}"
                </span>
              )}
            </>
          )}
        </p>
        <p className="text-[11px] text-muted-foreground/70">{ago}</p>
      </div>

      {/* Mark as read button (on hover) */}
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity self-center"
        onClick={(e) => {
          e.stopPropagation()
          onMarkRead()
        }}
        aria-label={t('notifications.markAsRead')}
      >
        <Check className="h-3 w-3" />
      </Button>
    </div>
  )
}
