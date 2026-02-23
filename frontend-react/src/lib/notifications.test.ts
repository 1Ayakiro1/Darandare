import { describe, it, expect, vi } from 'vitest'
import {
  getNotificationIcon,
  formatNotificationMessage,
  getNotificationCategory,
  getNotificationNavigationPath,
  getNotificationActionLabelKey,
} from './notifications'
import type { Notification } from '@/types/notification'

const t = vi.fn((k: string, params?: Record<string, unknown>) => {
  if (params) return `${k}(${JSON.stringify(params)})`
  return k
})

describe('notifications helpers', () => {
  it('getNotificationIcon returns Bell for unknown type', () => {
    const Icon = getNotificationIcon('system_announcement')
    expect(Icon).toBeDefined()
    expect(Icon.displayName || Icon.name).toBeDefined()
  })

  it('getNotificationCategory returns today for same day', () => {
    const now = new Date()
    expect(getNotificationCategory(now.toISOString())).toBe('today')
  })

  it('getNotificationCategory returns this-week for 3 days ago', () => {
    const d = new Date()
    d.setDate(d.getDate() - 3)
    expect(getNotificationCategory(d.toISOString())).toBe('this-week')
  })

  it('getNotificationCategory returns earlier for 10 days ago', () => {
    const d = new Date()
    d.setDate(d.getDate() - 10)
    expect(getNotificationCategory(d.toISOString())).toBe('earlier')
  })

  it('formatNotificationMessage uses t for comment type', () => {
    const n: Notification = {
      id: '1',
      type: 'comment',
      actor: { id: 'a', username: 'alice' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    const msg = formatNotificationMessage(n, t)
    expect(t).toHaveBeenCalledWith('notifications.messages.comment', { actor: 'alice' })
    expect(msg).toBe('notifications.messages.comment({"actor":"alice"})')
  })

  it('formatNotificationMessage uses pollEnded for poll_ended type', () => {
    const n: Notification = {
      id: '1',
      type: 'poll_ended',
      actor: { id: 'a', username: 'system' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    const msg = formatNotificationMessage(n, t)
    expect(t).toHaveBeenCalledWith('notifications.messages.pollEnded')
    expect(msg).toBeTruthy()
  })

  it('getNotificationNavigationPath returns article path for article_like', () => {
    const n: Notification = {
      id: '1',
      type: 'article_like',
      actor: { id: 'a', username: 'u' },
      article: { id: 'art1', title: 'Title' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/articles/art1')
  })

  it('getNotificationNavigationPath returns comment hash when article and comment present', () => {
    const n: Notification = {
      id: '1',
      type: 'comment',
      actor: { id: 'a', username: 'u' },
      article: { id: 'art1', title: 'Title' },
      comment: { id: 'c1', text: 'Hi' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/articles/art1#comment-c1')
  })

  it('getNotificationNavigationPath returns profile for follow', () => {
    const n: Notification = {
      id: '1',
      type: 'follow',
      actor: { id: 'user-uuid', username: 'u' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/profile/user-uuid')
  })

  it('getNotificationActionLabelKey returns viewArticle for article_like', () => {
    expect(getNotificationActionLabelKey('article_like')).toBe('notifications.action.viewArticle')
  })

  it('getNotificationActionLabelKey returns viewComment for comment', () => {
    expect(getNotificationActionLabelKey('comment')).toBe('notifications.action.viewComment')
  })
})
