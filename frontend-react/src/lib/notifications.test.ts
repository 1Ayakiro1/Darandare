import { describe, it, expect, vi } from 'vitest'
import {
  getNotificationIcon,
  formatNotificationMessage,
  getNotificationCategory,
  getNotificationNavigationPath,
  getNotificationActionLabelKey,
  formatNotificationDateKey,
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

  it('getNotificationCategory returns today for same calendar day', () => {
    const now = new Date()
    expect(getNotificationCategory(now.toISOString())).toBe('today')
  })

  it('getNotificationCategory returns yesterday for previous calendar day', () => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    d.setHours(12, 0, 0, 0)
    expect(getNotificationCategory(d.toISOString())).toBe('yesterday')
  })

  it('getNotificationCategory returns YYYY-MM-DD for older dates', () => {
    const d = new Date()
    d.setDate(d.getDate() - 3)
    d.setHours(12, 0, 0, 0)
    const key = getNotificationCategory(d.toISOString())
    expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('formatNotificationDateKey formats YYYY-MM-DD as DD.MM', () => {
    expect(formatNotificationDateKey('2024-12-28')).toBe('28.12')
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

  it('formatNotificationMessage uses articleAddedToCollection for article_added_to_collection', () => {
    const n: Notification = {
      id: '1',
      type: 'article_added_to_collection',
      actor: { id: 'a', username: 'bob' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    const msg = formatNotificationMessage(n, t)
    expect(t).toHaveBeenCalledWith('notifications.messages.articleAddedToCollection', { actor: 'bob' })
    expect(msg).toContain('articleAddedToCollection')
  })

  it('getNotificationNavigationPath returns article path for article_added_to_collection', () => {
    const n: Notification = {
      id: '1',
      type: 'article_added_to_collection',
      actor: { id: 'a', username: 'u' },
      article: { id: 'art1', title: 'Title' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/articles/art1')
  })

  it('getNotificationActionLabelKey returns viewArticle for article_added_to_collection', () => {
    expect(getNotificationActionLabelKey('article_added_to_collection')).toBe('notifications.action.viewArticle')
  })

  it('getNotificationNavigationPath returns comment hash for post_comment', () => {
    const n: Notification = {
      id: '1',
      type: 'post_comment',
      actor: { id: 'a', username: 'u' },
      post: { id: 'post1', title: 'My Post' },
      comment: { id: 'c1', text: 'Hi' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/posts/post1#comment-c1')
  })

  it('getNotificationNavigationPath returns post path without hash when no comment', () => {
    const n: Notification = {
      id: '1',
      type: 'post_comment',
      actor: { id: 'a', username: 'u' },
      post: { id: 'post1', title: 'My Post' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/posts/post1')
  })

  it('getNotificationNavigationPath returns comment hash for discussion_reply', () => {
    const n: Notification = {
      id: '1',
      type: 'discussion_reply',
      actor: { id: 'a', username: 'u' },
      discussion: { id: 'disc1', title: 'Topic' },
      comment: { id: 'c1', text: 'Reply' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/discussions/disc1#comment-c1')
  })

  it('getNotificationNavigationPath returns discussion path without hash when no comment', () => {
    const n: Notification = {
      id: '1',
      type: 'discussion_reply',
      actor: { id: 'a', username: 'u' },
      discussion: { id: 'disc1', title: 'Topic' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/discussions/disc1')
  })

  it('getNotificationNavigationPath returns comment hash for discussion_mention', () => {
    const n: Notification = {
      id: '1',
      type: 'discussion_mention',
      actor: { id: 'a', username: 'u' },
      discussion: { id: 'disc1', title: 'Topic' },
      comment: { id: 'c2', text: '@you' },
      isRead: false,
      createdAt: new Date().toISOString(),
    }
    expect(getNotificationNavigationPath(n)).toBe('/community/discussions/disc1#comment-c2')
  })
})
