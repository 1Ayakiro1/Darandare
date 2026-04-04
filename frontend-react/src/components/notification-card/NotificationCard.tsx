import { useCallback, memo } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { Megaphone } from '@phosphor-icons/react'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { getNotificationIcon, formatNotificationMessage } from '@/lib/notifications'
import { timeAgo } from '@/lib/date'
import type { Notification } from '@/types/notification'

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

export const NotificationCard = memo(function NotificationCard({ notification, onActivate, alignAvatarLeft }: NotificationCardProps) {
  const { t } = useTranslation()
  const Icon = getNotificationIcon(notification.type)
  const isSystemAnnouncement = notification.type === 'system_announcement'
  const isUnread = notification.isUnread ?? !notification.isRead
  const message = notification.message ?? formatNotificationMessage(notification, t as (key: string, params?: Record<string, unknown>) => string)
  const sourceTitle = getSourceTitle(notification)

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onActivate()
      }
    },
    [onActivate]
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
            {isSystemAnnouncement ? (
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
                  {timeAgo(notification.createdAt, t as (key: string, params?: Record<string, unknown>) => string, { omitAgo: true })}
                </span>
              </div>
              {/* Line 2: action text + «Title» (single line, truncate) */}
              <div className="text-sm text-muted-foreground truncate min-w-0">
                {message}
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
