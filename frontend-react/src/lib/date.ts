/**
 * Shared date/time helpers.
 */

export function timeAgo(
  createdAt: string,
  t: (key: string, params?: Record<string, unknown>) => string
): string {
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
