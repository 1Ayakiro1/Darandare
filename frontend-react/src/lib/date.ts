/**
 * Shared date/time helpers.
 */

export interface TimeAgoOptions {
  /** When true, uses short keys (minutes/hours/days) without "ago" suffix. */
  omitAgo?: boolean
}

const KEY = {
  justNow: 'notifications.popover.justNow',
  minutes: 'notifications.popover.minutes',
  hours: 'notifications.popover.hours',
  days: 'notifications.popover.days',
  minutesAgo: 'notifications.popover.minutesAgo',
  hoursAgo: 'notifications.popover.hoursAgo',
  daysAgo: 'notifications.popover.daysAgo',
} as const

export function timeAgo(
  createdAt: string,
  t: (key: string, params?: Record<string, unknown>) => string,
  options?: TimeAgoOptions
): string {
  const now = Date.now()
  const diff = now - new Date(createdAt).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t(KEY.justNow)
  if (minutes < 60) {
    return options?.omitAgo ? t(KEY.minutes, { count: minutes }) : t(KEY.minutesAgo, { count: minutes })
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return options?.omitAgo ? t(KEY.hours, { count: hours }) : t(KEY.hoursAgo, { count: hours })
  }
  const days = Math.floor(hours / 24)
  return options?.omitAgo ? t(KEY.days, { count: days }) : t(KEY.daysAgo, { count: days })
}
