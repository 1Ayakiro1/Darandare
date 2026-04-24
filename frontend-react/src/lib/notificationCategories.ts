import type { Notification, NotificationType } from '@/types/notification'

export type NotificationUiCategory =
  | 'all'
  | 'comments'
  | 'reactions'
  | 'followers'
  | 'posts'
  | 'system'

const CATEGORY_TYPE_MAP: Record<Exclude<NotificationUiCategory, 'all'>, NotificationType[]> = {
  comments: [
    'comment',
    'comment_reply',
    'discussion_reply',
    'discussion_reply_accepted',
    'discussion_mention',
  ],
  reactions: ['article_like', 'comment_like', 'article_added_to_collection', 'post_reaction', 'poll_ended'],
  followers: ['follow'],
  posts: ['post_comment', 'blog_new_post'],
  system: ['system_announcement', 'article_published', 'user_banned', 'content_deleted'],
}

export type NotificationStatusFilter = 'all' | 'unread' | 'read'

export function getUiCategoryForType(type: NotificationType): NotificationUiCategory {
  if (CATEGORY_TYPE_MAP.comments.includes(type)) return 'comments'
  if (CATEGORY_TYPE_MAP.reactions.includes(type)) return 'reactions'
  if (CATEGORY_TYPE_MAP.followers.includes(type)) return 'followers'
  if (CATEGORY_TYPE_MAP.posts.includes(type)) return 'posts'
  if (CATEGORY_TYPE_MAP.system.includes(type)) return 'system'

  return 'all'
}

export function getNotificationUiCategory(notification: Notification): NotificationUiCategory {
  return getUiCategoryForType(notification.type)
}

export function getNotificationStatus(notification: Notification): NotificationStatusFilter {
  return notification.isRead ? 'read' : 'unread'
}

export function filterNotificationsByStatus(
  notifications: Notification[],
  status: NotificationStatusFilter
): Notification[] {
  if (status === 'all') return notifications
  const shouldBeRead = status === 'read'
  return notifications.filter((n) => n.isRead === shouldBeRead)
}

export function filterNotificationsByUiCategory(
  notifications: Notification[],
  category: NotificationUiCategory
): Notification[] {
  if (category === 'all') return notifications
  const allowedTypes = new Set(CATEGORY_TYPE_MAP[category])
  return notifications.filter((n) => allowedTypes.has(n.type))
}

export function countByUiCategory(
  notifications: Notification[],
  status: NotificationStatusFilter
): Record<NotificationUiCategory, number> {
  const counts: Record<NotificationUiCategory, number> = {
    all: 0,
    comments: 0,
    reactions: 0,
    followers: 0,
    posts: 0,
    system: 0,
  }

  const byStatus = filterNotificationsByStatus(notifications, status)

  for (const n of byStatus) {
    counts.all += 1
    const cat = getNotificationUiCategory(n)
    if (cat !== 'all') {
      counts[cat] += 1
    }
  }

  return counts
}

