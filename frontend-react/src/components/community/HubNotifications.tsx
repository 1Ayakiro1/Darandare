import { useTranslation } from '@/hooks/useTranslation'
import { Bell } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { getNotifications, getUnreadCount } from '@/api/notifications'
import { useAuthStore } from '@/stores/authStore'
import { formatNotificationMessage } from '@/lib/notifications'

export function HubNotifications() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', 'hub'],
    queryFn: () => getNotifications(0, 3),
    enabled: !!user,
  })

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: getUnreadCount,
    enabled: !!user,
  })

  if (!user) return null

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 relative overflow-hidden shadow-sm"
      )}
      aria-label="Notifications"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-primary/10 text-primary relative">
            <Bell weight="fill" className="h-4 w-4" aria-hidden />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-[var(--radius-full)] bg-destructive text-[9px] font-bold text-destructive-foreground">
              </span>
            )}
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground leading-tight">
              {t('communityHub.widgets.notifications.title', { defaultValue: 'Notifications' })}
            </h3>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0 
                ? t('communityHub.widgets.notifications.unread', { count: unreadCount, defaultValue: `${unreadCount} unread` })
                : t('communityHub.widgets.notifications.allRead', { defaultValue: 'All caught up' })}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-3">
        {notifications.length > 0 ? (
          notifications.slice(0, 3).map((n: any) => (
            <div key={n.id} className={cn("text-sm line-clamp-2", n.isRead ? "text-muted-foreground" : "text-foreground font-medium")}>
              {formatNotificationMessage(n, t as any)}
            </div>
          ))
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground text-center">
            {t('communityHub.widgets.notifications.empty', { defaultValue: 'No new notifications right now.' })}
          </div>
        )}
      </div>

      <Link
        to="/community/notifications"
        className="mt-4 text-xs font-medium text-primary hover:underline w-fit"
      >
        {t('communityHub.widgets.notifications.viewAll', { defaultValue: 'View all' })}
      </Link>
    </section>
  )
}
