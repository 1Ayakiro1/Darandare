import { describe, it, expect, vi } from 'vitest'
import { timeAgo } from './date'

describe('timeAgo', () => {
  const t = vi.fn((key: string, params?: Record<string, unknown>) => {
    if (params) return `${key}(${JSON.stringify(params)})`
    return key
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns justNow for date within last minute', () => {
    const now = new Date()
    const thirtySecondsAgo = new Date(now.getTime() - 30_000).toISOString()
    expect(timeAgo(thirtySecondsAgo, t)).toBe('notifications.popover.justNow')
    expect(t).toHaveBeenCalledWith('notifications.popover.justNow')
  })

  it('returns minutesAgo with count for 5 minutes ago', () => {
    const now = new Date()
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60_000).toISOString()
    expect(timeAgo(fiveMinutesAgo, t)).toBe('notifications.popover.minutesAgo({"count":5})')
    expect(t).toHaveBeenCalledWith('notifications.popover.minutesAgo', { count: 5 })
  })

  it('returns hoursAgo with count for 2 hours ago', () => {
    const now = new Date()
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60_000).toISOString()
    expect(timeAgo(twoHoursAgo, t)).toBe('notifications.popover.hoursAgo({"count":2})')
    expect(t).toHaveBeenCalledWith('notifications.popover.hoursAgo', { count: 2 })
  })

  it('returns daysAgo with count for 3 days ago', () => {
    const now = new Date()
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60_000).toISOString()
    expect(timeAgo(threeDaysAgo, t)).toBe('notifications.popover.daysAgo({"count":3})')
    expect(t).toHaveBeenCalledWith('notifications.popover.daysAgo', { count: 3 })
  })
})
