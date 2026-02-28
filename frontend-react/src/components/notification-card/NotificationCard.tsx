import { useCallback, memo } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { Megaphone } from 'lucide-react'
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
}

function getSourceTitle(notification: NotificationCardNotification): string | undefined {
  return notification.article?.title ?? notification.post?.title ?? notification.discussion?.title
}

function truncateTitle(title: string, maxLength: number = 60): string {
  if (title.length <= maxLength) return title
  return title.slice(0, maxLength) + '…'
}

export const NotificationCard = memo(function NotificationCard({ notification, onActivate }: NotificationCardProps) {
  const { t } = useTranslation()
  const Icon = getNotificationIcon(notification.type)
  const isSystemAnnouncement = notification.type === 'system_announcement'
  const isUnread = notification.isUnread ?? !notification.isRead
  const message = notification.message ?? formatNotificationMessage(notification, t)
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
    <div className="flex w-full items-stretch gap-2">
      <Card
        role="button"
        tabIndex={0}
        onClick={onActivate}
        onKeyDown={handleKeyDown}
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
