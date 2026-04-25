import { useState, useRef, useEffect, useCallback, type RefObject } from 'react'
import { useNavigate } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowRight, CircleNotch } from '@phosphor-icons/react'
import { Bell } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { getNotifications, getUnreadCount, markAsRead, getRecentNotifications } from '@/api/notifications'
import { getNotificationAds, recordAdImpression } from '@/api/ads'
import type { Notification, NotificationType } from '@/types/notification'
import type { FeedAd } from '@/types/ad'
import { cn } from '@/lib/utils'
import { getNotificationNavigationPath } from '@/lib/notifications'
import { NotificationCard } from '@/components/notification-card'
import { FEED_CARD_GAP_CLASS } from '@/lib/constants'
import { queryKeys, NOTIFICATIONS_STALE_TIME, NOTIFICATIONS_GC_TIME } from '@/lib/queryConstants'

// ─── constants ────────────────────────────────────────

const POPOVER_MAX_ITEMS = 8
const PANEL_WIDTH = 380
const PANEL_MAX_HEIGHT = 440

export interface NotificationPopoverProps {
  /** When true, trigger uses larger size and rail-style hover (e.g. for sidebar footer). */
  triggerVariant?: 'default' | 'sidebar'
  /** When set with triggerVariant="sidebar", panel opens inside this container (aside) with same width as footer card. */
  containerRef?: RefObject<HTMLElement | null>
  /** When set with triggerVariant="sidebar", panel bottom is kept 8px above this element (footer card) for consistent gap. */
  footerCardRef?: RefObject<HTMLElement | null>
}

// ─── component ────────────────────────────────────────

export function NotificationPopover({ triggerVariant = 'default', containerRef, footerCardRef }: NotificationPopoverProps = {}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const queryClient = useQueryClient()

  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (typeof document !== 'undefined' && document.body) setPortalTarget(document.body)
  }, [])

  const [isOpen, setIsOpen] = useState(false)
  const [bellPressed, setBellPressed] = useState(false)
  const [triggerPressed, setTriggerPressed] = useState(false)
  const triggerPressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bellRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [panelPos, setPanelPos] = useState<{
    top?: number
    bottom?: number
    right?: number
    left?: number
    width?: number
    maxHeight?: number
  } | null>(null)

  const listKeyAll = queryKeys.notificationsList({})

  // ── data (popover shows unread first, then recent if no unread) ──
  const { data: unreadCount = 0 } = useQuery({
    queryKey: queryKeys.notificationsUnreadCount(),
    queryFn: getUnreadCount,
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })

  // Fetch all notifications for unread filtering
  const { data: notifications = [], isLoading: isLoadingAll } = useQuery({
    queryKey: listKeyAll,
    queryFn: () => getNotifications(0, 100),
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
    enabled: isOpen,
    refetchOnMount: true,
  })

  // Fetch recent notifications only when no unread (optimization)
  const { data: recentNotifications = [], isLoading: isLoadingRecent } = useQuery({
    queryKey: ['notifications', 'recent', POPOVER_MAX_ITEMS],
    queryFn: () => getRecentNotifications(POPOVER_MAX_ITEMS),
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
    enabled: isOpen && unreadCount === 0,
    refetchOnMount: true,
  })

  // Fetch notification-type ad campaigns
  const { data: adNotifications = [] } = useQuery({
    queryKey: ['notification-ads'],
    queryFn: () => getNotificationAds(3),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: isOpen,
  })

  // Show unread first, but if no unread, show recent notifications
  // Merge ad notifications into the list
  const displayNotifications = (() => {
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
    const unread = notifications.filter((n) => !n.isRead)
    const base = unread.length > 0
      ? unread.slice(0, POPOVER_MAX_ITEMS)
      : recentNotifications.slice(0, POPOVER_MAX_ITEMS)
    // Insert 1st ad after 2nd notification
    const result: Notification[] = []
    let adIdx = 0
    for (let i = 0; i < base.length; i++) {
      result.push(base[i])
      if (i === 1 && adIdx < adNotifs.length) {
        result.push(adNotifs[adIdx++])
      }
    }
    while (adIdx < adNotifs.length && result.length < POPOVER_MAX_ITEMS) {
      result.push(adNotifs[adIdx++])
    }
    return result.slice(0, POPOVER_MAX_ITEMS)
  })()

  const isLoading = isLoadingAll || (unreadCount === 0 && isLoadingRecent)

  // ── mutations (invalidate prefix so all list variants and page stay in sync) ──
  const markAsReadMutation = useMutation({
    mutationFn: markAsRead,
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationsPrefix() })
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationsUnreadCount() })
      await queryClient.cancelQueries({ queryKey: ['notifications', 'recent'] })
      const previousNotifications = queryClient.getQueryData<Notification[]>(listKeyAll)
      const previousUnreadCount = queryClient.getQueryData<number>(queryKeys.notificationsUnreadCount())
      const previousRecent = queryClient.getQueryData<Notification[]>(['notifications', 'recent', POPOVER_MAX_ITEMS])
      if (previousNotifications) {
        const readAt = new Date().toISOString()
        queryClient.setQueryData<Notification[]>(listKeyAll, (old) =>
          old?.map((n) => (n.id === notificationId ? { ...n, isRead: true, readAt } : n))
        )
      }
      if (previousUnreadCount !== undefined) {
        queryClient.setQueryData<number>(queryKeys.notificationsUnreadCount(), (old) =>
          old === undefined ? 0 : Math.max(0, old - 1)
        )
      }
      return { previousNotifications, previousUnreadCount, previousRecent }
    },
    onError: (_err, _id, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(listKeyAll, context.previousNotifications)
      }
      if (context?.previousUnreadCount !== undefined) {
        queryClient.setQueryData(queryKeys.notificationsUnreadCount(), context.previousUnreadCount)
      }
      if (context?.previousRecent) {
        queryClient.setQueryData(['notifications', 'recent', POPOVER_MAX_ITEMS], context.previousRecent)
      }
    },
    onSuccess: (updatedNotification, notificationId) => {
      queryClient.setQueryData<Notification[]>(listKeyAll, (old) => {
        if (!old) return old
        return old.map((n) =>
          n.id === notificationId
            ? { ...n, isRead: updatedNotification.isRead, readAt: updatedNotification.readAt }
            : n
        )
      })
      queryClient.setQueryData<number>(queryKeys.notificationsUnreadCount(), (old) =>
        old === undefined ? 0 : Math.max(0, old - 1)
      )
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationsPrefix() })
      queryClient.invalidateQueries({ queryKey: ['notifications', 'recent'] })
    },
  })

  // ── positioning ──
  const updatePosition = useCallback(() => {
    if (!bellRef.current) return
    const rect = bellRef.current.getBoundingClientRect()
    const padding = 12

    if (triggerVariant === 'sidebar' && containerRef?.current) {
      const containerRect = containerRef.current.getBoundingClientRect()
      const footerRect = footerCardRef?.current
        ? footerCardRef.current.getBoundingClientRect()
        : null
      const inset = 8 // same as footer wrapper px-2 / pb-2

      // Horizontal position & width:
      // - if есть footerCardRef → строго совпадаем с карточкой (left + width)
      // - иначе fallback к отступам контейнера
      const left = footerRect ? footerRect.left : containerRect.left + inset
      const panelWidth = footerRect ? footerRect.width : containerRect.width - inset * 2

      // Вертикальная позиция:
      // - если есть футер‑карточка: якорим по низу (панель вплотную к ней, 8px над ней)
      // - иначе: как раньше — верх панели не выше контейнера и не выше PANEL_MAX_HEIGHT над колокольчиком
      const gapBottom = footerRect ? footerRect.top - inset : rect.top - inset
      const maxHeight = Math.max(
        0,
        Math.min(PANEL_MAX_HEIGHT, gapBottom - (containerRect.top + inset)),
      )

      if (footerRect) {
        const bottom = window.innerHeight - (footerRect.top - inset)
        setPanelPos({ bottom, left, width: panelWidth, maxHeight })
      } else {
        const top = Math.max(containerRect.top + inset, rect.top - PANEL_MAX_HEIGHT - inset)
        setPanelPos({ top, left, width: panelWidth, maxHeight })
      }
    } else if (triggerVariant === 'sidebar') {
      const top = Math.max(padding, rect.top - PANEL_MAX_HEIGHT - 8)
      const left = Math.max(padding, Math.min(rect.left, window.innerWidth - PANEL_WIDTH - padding))
      setPanelPos({ top, left })
    } else {
      const right = window.innerWidth - rect.right
      setPanelPos({ top: rect.bottom + 8, right: Math.max(right, padding) })
    }
  }, [triggerVariant, containerRef, footerCardRef])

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

  useEffect(() => () => {
    if (triggerPressTimeoutRef.current) clearTimeout(triggerPressTimeoutRef.current)
  }, [])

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
    const path = getNotificationNavigationPath(notification)
    navigate(path)
  }

  const handleViewAll = () => {
    setIsOpen(false)
    navigate(`${communityBase}/notifications`)
  }

  // ── render ──
  return (
    <>
      {/* Bell button with animation */}
      <button
        ref={bellRef}
        onClick={handleBellClick}
        className={cn(
          'relative hidden lg:inline-flex items-center justify-center rounded-[var(--radius-md)] transition-transform duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          triggerVariant === 'sidebar'
            ? 'group h-10 w-10 shrink-0 bg-transparent'
            : 'h-9 w-9 rounded-[var(--radius-sm)] hover:bg-accent hover:text-accent-foreground',
          isOpen && (triggerVariant === 'sidebar' ? '' : 'bg-accent text-accent-foreground'),
        )}
        style={triggerVariant === 'sidebar' && triggerPressed ? { transform: 'scale(0.98)' } : undefined}
        onPointerDown={() => triggerVariant === 'sidebar' && setTriggerPressed(true)}
        onPointerUp={() => {
          if (triggerVariant !== 'sidebar') return
          if (triggerPressTimeoutRef.current) clearTimeout(triggerPressTimeoutRef.current)
          triggerPressTimeoutRef.current = setTimeout(() => setTriggerPressed(false), 120)
        }}
        onPointerLeave={() => {
          if (triggerVariant === 'sidebar') {
            if (triggerPressTimeoutRef.current) {
              clearTimeout(triggerPressTimeoutRef.current)
              triggerPressTimeoutRef.current = null
            }
            setTriggerPressed(false)
          }
        }}
        aria-label={t('accountSheet.notifications')}
        aria-expanded={isOpen}
      >
        {triggerVariant === 'sidebar' && (
          <span
            className={cn(
              'pointer-events-none absolute inset-0 z-0 rounded-[var(--radius-md)] bg-transparent transition-colors group-hover:bg-surface-hover group-active:bg-muted/80',
              isOpen && 'bg-surface-hover'
            )}
            aria-hidden
          />
        )}
        <motion.div
          className={cn('flex items-center justify-center', triggerVariant === 'sidebar' && 'relative z-10')}
          animate={
            bellPressed
              ? { rotate: [0, -15, 12, -8, 5, 0], scale: [1, 1.15, 1] }
              : {}
          }
          transition={{ duration: 0.5, ease: 'easeOut' }}
          onAnimationComplete={() => setBellPressed(false)}
        >
          {triggerVariant === 'sidebar' ? (
            <Bell size={20} weight={isOpen ? 'fill' : 'regular'} className="shrink-0 text-foreground" aria-hidden />
          ) : (
            <Bell size={18} weight="regular" className="shrink-0" aria-hidden />
          )}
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

      {/* Panel (portal) — only after mount so document.body exists (avoids "Target container is not a DOM element") */}
      {portalTarget &&
      createPortal(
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
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              style={{
                position: 'fixed',
                ...(panelPos.bottom != null
                  ? { bottom: panelPos.bottom }
                  : { top: panelPos.top ?? 0 }),
                ...(panelPos.left != null ? { left: panelPos.left } : { right: panelPos.right }),
                width: panelPos.width ?? PANEL_WIDTH,
                maxHeight: panelPos.maxHeight ?? PANEL_MAX_HEIGHT,
                zIndex: 9999,
              }}
              className={cn(
                'flex flex-col overflow-hidden rounded-[var(--radius-lg)] border shadow-sm',
                triggerVariant === 'sidebar'
                  ? 'border-border/60 bg-surface-subtle text-foreground'
                  : 'border-border bg-popover text-popover-foreground shadow-lg'
              )}
            >
              {/* Header */}
              <div className="px-2 py-2 font-semibold text-xs uppercase tracking-wide text-muted-foreground">
                {t('notifications.title')}
                {unreadCount > 0 && (
                  <span> · {unreadCount}</span>
                )}
              </div>

              <div className="h-px bg-muted" />

              {/* Notification list */}
              <div className="flex-1 min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain">
                {isLoading ? (
                  <div className="flex items-center justify-center py-10">
                    <CircleNotch size={20} className="animate-spin text-muted-foreground" />
                  </div>
                ) : displayNotifications.length === 0 ? (
                  <p className="px-2 py-4 text-center text-sm text-muted-foreground">
                    {unreadCount > 0 
                      ? t('notifications.popover.nothingNew')
                      : t('notifications.popover.noNotifications')
                    }
                  </p>
                ) : (
                  <div
                    className={cn(
                      'min-w-0',
                      triggerVariant === 'sidebar'
                        ? 'py-[10px] pl-[6px] pr-2 space-y-3'
                        : cn('py-2 px-2', FEED_CARD_GAP_CLASS)
                    )}
                  >
                    {displayNotifications.map((notification) => (
                      <NotificationCard
                        key={notification.id}
                        notification={{ ...notification, isUnread: !notification.isRead }}
                        onActivate={() => handleNotificationClick(notification)}
                        alignAvatarLeft={triggerVariant === 'sidebar'}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="h-px bg-muted" />

              {/* Footer */}
              <button
                onClick={handleViewAll}
                className="flex items-center justify-center gap-2 px-2 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {t('notifications.popover.viewAll')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </motion.div>
            </>
          )}
        </AnimatePresence>,
        portalTarget,
      )}
    </>
  )
}

