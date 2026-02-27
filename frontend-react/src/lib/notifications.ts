/**
 * Shared helpers for notification display and navigation.
 * Used by NotificationsPage and NotificationPopover.
 */
import {
  Bell,
  MessageCircle,
  Heart,
  Users,
  FileText,
  Megaphone,
  type LucideIcon,
} from 'lucide-react'
import type { Notification, NotificationCategory, NotificationType } from '@/types/notification'

export function getNotificationIcon(type: NotificationType): LucideIcon {
  switch (type) {
    case 'comment':
    case 'comment_reply':
      return MessageCircle
    case 'article_like':
    case 'comment_like':
      return Heart
    case 'follow':
      return Users
    case 'article_published':
      return FileText
    case 'system_announcement':
      return Megaphone
    case 'post_comment':
    case 'post_reaction':
      return MessageCircle
    case 'channel_new_post':
      return FileText
    case 'discussion_reply':
    case 'discussion_reply_accepted':
    case 'discussion_mention':
      return MessageCircle
    case 'poll_ended':
      return Bell
    default:
      return Bell
  }
}

export function formatNotificationMessage(
  notification: Notification,
  t: (key: string, params?: Record<string, unknown>) => string
): string {
  const actorName = notification.actor.username
  const threshold = notification.metadata?.threshold

  switch (notification.type) {
    case 'comment':
      return t('notifications.messages.comment', { actor: actorName })
    case 'comment_reply':
      return t('notifications.messages.commentReply', { actor: actorName })
    case 'follow':
      return t('notifications.messages.follow', { actor: actorName })
    case 'article_published':
      return t('notifications.messages.articlePublished', { actor: actorName })
    case 'article_like':
      if (!threshold || threshold === 1) {
        return t('notifications.messages.articleLikeFirst', { actor: actorName })
      }
      return t('notifications.messages.articleLikeThreshold', { threshold })
    case 'comment_like':
      if (!threshold || threshold === 1) {
        return t('notifications.messages.commentLikeFirst', { actor: actorName })
      }
      return t('notifications.messages.commentLikeThreshold', { threshold })
    case 'system_announcement': {
      const title = (notification.metadata?.title as string) ?? ''
      const message = (notification.metadata?.message as string) ?? ''
      if (title) return message ? `${title} — ${message}` : title
      return message || t('notifications.messages.systemAnnouncement')
    }
    case 'post_comment':
      return t('notifications.messages.postComment', { actor: actorName })
    case 'post_reaction':
      return t('notifications.messages.postReaction', { actor: actorName })
    case 'channel_new_post':
      return t('notifications.messages.channelNewPost', { actor: actorName })
    case 'discussion_reply':
      return t('notifications.messages.discussionReply', { actor: actorName })
    case 'discussion_reply_accepted':
      return t('notifications.messages.discussionReplyAccepted', { actor: actorName })
    case 'discussion_mention':
      return t('notifications.messages.discussionMention', { actor: actorName })
    case 'poll_ended':
      return t('notifications.messages.pollEnded')
    default:
      return t('notifications.messages.unknown')
  }
}

export function getNotificationCategory(createdAt: string): NotificationCategory {
  const now = new Date()
  const notificationDate = new Date(createdAt)
  const diffMs = now.getTime() - notificationDate.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)

  if (diffDays < 1) return 'today'
  if (diffDays < 7) return 'this-week'
  return 'earlier'
}

export function getNotificationNavigationPath(notification: Notification): string {
  const realmPrefix = notification.realmSlug ? `/${notification.realmSlug}` : ''
  switch (notification.type) {
    case 'comment':
    case 'comment_reply':
      if (notification.article?.id && notification.comment?.id) {
        return `${realmPrefix}/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) return `${realmPrefix}/community/articles/${notification.article.id}`
      return '/'
    case 'article_like':
    case 'article_published':
      if (notification.article?.id) return `${realmPrefix}/community/articles/${notification.article.id}`
      return '/'
    case 'comment_like':
      if (notification.article?.id && notification.comment?.id) {
        return `${realmPrefix}/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) return `${realmPrefix}/community/articles/${notification.article.id}`
      return '/'
    case 'follow':
      if (notification.actor?.id) return `${realmPrefix}/profile/${notification.actor.id}`
      return '/'
    case 'system_announcement':
      return `${realmPrefix || ''}/community/notifications` || '/community/notifications'
    case 'post_comment':
    case 'post_reaction':
    case 'channel_new_post':
      if (notification.post?.id) return `${realmPrefix}/community/posts/${notification.post.id}`
      return '/'
    case 'discussion_reply':
    case 'discussion_reply_accepted':
    case 'discussion_mention':
      if (notification.discussion?.id) return `${realmPrefix}/community/discussions/${notification.discussion.id}`
      return '/'
    case 'poll_ended':
      return '/'
    default:
      return '/'
  }
}

/** i18n key for the view-action label/aria-label by type */
export function getNotificationActionLabelKey(type: NotificationType): string {
  switch (type) {
    case 'comment':
    case 'comment_reply':
    case 'comment_like':
      return 'notifications.action.viewComment'
    case 'article_like':
    case 'article_published':
      return 'notifications.action.viewArticle'
    case 'follow':
      return 'notifications.action.viewProfile'
    case 'system_announcement':
      return 'notifications.action.viewNotification'
    case 'post_comment':
    case 'post_reaction':
    case 'channel_new_post':
      return 'notifications.action.viewPost'
    case 'discussion_reply':
    case 'discussion_reply_accepted':
    case 'discussion_mention':
      return 'notifications.action.viewDiscussion'
    case 'poll_ended':
      return 'notifications.view'
    default:
      return 'notifications.view'
  }
}
