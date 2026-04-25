import { useCallback, useState, memo } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { Megaphone, CaretDown, ArrowSquareOut } from '@phosphor-icons/react'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { getNotificationIcon, formatNotificationMessage } from '@/lib/notifications'
import { timeAgo } from '@/lib/date'
import type { Notification } from '@/types/notification'
import { BANNER_SIZE_HEIGHTS, type BannerSize } from '@/types/ad'

export type NotificationCardNotification = Notification & { message?: string; isUnread?: boolean }

export interface NotificationCardProps {
  notification: NotificationCardNotification
  onActivate: () => void
  /** When true, removes left padding so the card avatar aligns with sidebar footer avatar. */
  alignAvatarLeft?: boolean
}

function getSourceTitle(notification: NotificationCardNotification): string | undefined {
  return notification.article?.title ?? notification.post?.title ?? notification.discussion?.title
}

function truncateTitle(title: string, maxLength: number = 60): string {
  if (title.length <= maxLength) return title
  return title.slice(0, maxLength) + '…'
}

function getExpandableContent(notification: NotificationCardNotification): string | null {
  const meta = notification.metadata
  if (!meta) return null

  // System announcements: show full message
  if (notification.type === 'system_announcement') {
    const msg = (meta.message as string) ?? ''
    return msg || null
  }

  // User banned: show reason
  if (notification.type === 'user_banned') {
    const reason = (meta.reason as string) ?? ''
    return reason || null
  }

  // Content deleted: show reason
  if (notification.type === 'content_deleted') {
    const reason = (meta.reason as string) ?? ''
    return reason || null
  }

  // Comments: show full comment text
  if (notification.comment?.text) {
    return notification.comment.text
  }

  // Article like threshold: show milestone info
  if (notification.type === 'article_like' && meta.threshold && meta.threshold > 1) {
    const likesCount = meta.likesCount as number | undefined
    return likesCount ? `${likesCount} likes` : null
  }

  return null
}

export const NotificationCard = memo(function NotificationCard({ notification, onActivate, alignAvatarLeft }: NotificationCardProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const Icon = getNotificationIcon(notification.type)
  const isSystemAnnouncement = notification.type === 'system_announcement'
  const isAd = notification.type === 'ad'
  const isUnread = notification.isUnread ?? !notification.isRead
  const message = notification.message ?? formatNotificationMessage(notification, t as (key: string, params?: Record<string, unknown>) => string)
  const sourceTitle = getSourceTitle(notification)
  const expandableContent = getExpandableContent(notification)

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onActivate()
      }
    },
    [onActivate]
  )

  const handleToggleExpand = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation()
      setExpanded((prev) => !prev)
    },
    []
  )

  return (
    <div className={cn('flex w-full gap-2', alignAvatarLeft ? 'items-start' : 'items-stretch')}>
      <Card
        role="button"
        tabIndex={0}
        onClick={onActivate}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative min-w-0 overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-colors hover:bg-surface-hover/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          alignAvatarLeft ? 'w-full' : 'flex-1 min-w-0'
        )}
      >
        <CardContent
          className={cn(
            'relative flex flex-col p-0',
            alignAvatarLeft ? 'py-0 pl-1 pr-[var(--card-padding-inline)]' : 'py-[var(--card-padding-block)] px-[var(--card-padding-inline)]'
          )}
        >
          <header className="flex items-start gap-3">
            {isAd ? (
              <Avatar className="h-10 w-10 shrink-0 rounded-[var(--radius-sm)] border-0 bg-primary/5 ring-1 ring-primary/20">
                <AvatarImage src={notification.metadata?.ad_image_url as string || undefined} alt="" className="rounded-[var(--radius-sm)] object-cover" />
                <AvatarFallback className="rounded-[var(--radius-sm)] bg-primary/5 text-primary">
                  <Megaphone className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
            ) : isSystemAnnouncement ? (
              <Avatar className="h-10 w-10 shrink-0 rounded-[var(--radius-sm)] border-0 bg-primary/5 ring-1 ring-border/20">
                <AvatarImage src="/darandare_app_logo.png" alt="Aetheris" className="rounded-[var(--radius-sm)]" />
                <AvatarFallback className="rounded-[var(--radius-sm)] bg-primary/5 text-primary">
                  <Megaphone className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
            ) : (
              <Avatar className="h-10 w-10 shrink-0 rounded-[var(--radius-sm)] border-0 bg-muted/40 ring-1 ring-border/20">
                <AvatarImage src={notification.actor.avatar || undefined} alt={notification.actor.username} className="rounded-[var(--radius-sm)]" />
                <AvatarFallback className="rounded-[var(--radius-sm)] bg-muted/40 text-muted-foreground">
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
                  {isAd ? (notification.metadata?.advertiser_name as string || t('settings.advertising.adBadge')) : isSystemAnnouncement ? 'Aetheris' : notification.actor.username}
                </span>
                {isAd && (
                  <Badge variant="secondary" className="text-[10px] px-1 py-0 h-3.5 sm:h-4 bg-primary/10 text-primary shrink-0">
                    {t('settings.advertising.adBadge')}
                  </Badge>
                )}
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
                  {timeAgo(notification.createdAt, t as (key: string, params?: Record<string, unknown>) => string, { omitAgo: true })}
                </span>
              </div>
              {/* Line 2: action text + «Title» */}
              <div className={cn('text-sm text-muted-foreground min-w-0', !expanded && 'truncate')}>
                {message}
                {sourceTitle && !isAd && (
                  <span className="ml-1 font-medium text-foreground/90">
                    «{expanded ? sourceTitle : truncateTitle(sourceTitle, 40)}»
                  </span>
                )}
              </div>
              {/* Ad link */}
              {isAd && notification.metadata?.link_url && (() => {
                try {
                  const hostname = new URL(notification.metadata.link_url as string).hostname
                  return (
                    <div className="flex items-center gap-1 mt-0.5 text-xs text-primary/70">
                      <ArrowSquareOut size={12} />
                      <span className="truncate max-w-[200px]">{hostname}</span>
                    </div>
                  )
                } catch { return null }
              })()}
              {/* Expandable details */}
              {expanded && expandableContent && (
                <div className="mt-1.5 text-sm text-foreground/80 whitespace-pre-wrap break-words rounded-[var(--radius-sm)] bg-muted/30 px-2.5 py-2">
                  {expandableContent}
                </div>
              )}
            </div>
            {/* Expand/collapse chevron */}
            {expandableContent && (
              <button
                type="button"
                onClick={handleToggleExpand}
                className={cn(
                  'shrink-0 ml-1 p-0.5 rounded-[var(--radius-sm)] text-muted-foreground/60 transition-all duration-200 hover:text-foreground hover:bg-surface-hover/80',
                  expanded && 'text-foreground'
                )}
                aria-label={expanded ? t('common.collapse') : t('common.expand')}
              >
                <CaretDown
                  size={16}
                  weight="bold"
                  className={cn('transition-transform duration-200', expanded && 'rotate-180')}
                />
              </button>
            )}
          </header>
          {/* Ad banner image at the bottom */}
          {isAd && notification.metadata?.ad_image_url && (() => {
            const size = (notification.metadata?.ad_banner_size as BannerSize) ?? 'medium'
            const height = BANNER_SIZE_HEIGHTS[size] ?? 160
            return (
              <div className={cn(
                'mt-2 overflow-hidden rounded-[var(--radius-sm)]',
                alignAvatarLeft ? 'mx-1 mb-1' : '-mx-[var(--card-padding-inline)] mb-[calc(-1*var(--card-padding-block))]'
              )}>
                <img
                  src={notification.metadata.ad_image_url as string}
                  alt={notification.metadata?.ad_title as string || 'Ad banner'}
                  className="w-full object-cover"
                  style={{ maxHeight: height }}
                />
              </div>
            )
          })()}
        </CardContent>
      </Card>
    </div>
  )
})
