/**
 * Shared helpers for notification display and navigation.
 * Used by NotificationsPage and NotificationPopover.
 */
import {
  Bell,
  ChatCircle,
  Heart,
  Users,
  FileText,
  Megaphone,
  FolderPlus,
  Prohibit,
  Trash,
  type Icon,
} from '@phosphor-icons/react'
import type { Notification, NotificationType } from '@/types/notification'

export function getNotificationIcon(type: NotificationType): Icon {
  switch (type) {
    case 'comment':
    case 'comment_reply':
      return ChatCircle
    case 'article_like':
    case 'comment_like':
      return Heart
    case 'article_added_to_collection':
      return FolderPlus
    case 'follow':
      return Users
    case 'article_published':
      return FileText
    case 'system_announcement':
      return Megaphone
    case 'user_banned':
      return Prohibit
    case 'content_deleted':
      return Trash
    case 'post_comment':
    case 'post_reaction':
      return ChatCircle
    case 'blog_new_post':
      return FileText
    case 'discussion_reply':
    case 'discussion_reply_accepted':
    case 'discussion_mention':
      return ChatCircle
    case 'poll_ended':
      return Bell
    case 'ad':
      return Megaphone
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
    case 'article_added_to_collection':
      return t('notifications.messages.articleAddedToCollection', { actor: actorName })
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
    case 'blog_new_post':
      return t('notifications.messages.blogNewPost', { actor: actorName })
    case 'discussion_reply':
      return t('notifications.messages.discussionReply', { actor: actorName })
    case 'discussion_reply_accepted':
      return t('notifications.messages.discussionReplyAccepted', { actor: actorName })
    case 'discussion_mention':
      return t('notifications.messages.discussionMention', { actor: actorName })
    case 'poll_ended':
      return t('notifications.messages.pollEnded')
    case 'user_banned': {
      const reason = (notification.metadata?.reason as string) ?? ''
      return reason
        ? t('notifications.messages.userBannedWithReason', { reason })
        : t('notifications.messages.userBanned')
    }
    case 'content_deleted': {
      const contentType = (notification.metadata?.content_type as string) ?? ''
      const contentTitle = (notification.metadata?.content_title as string) ?? ''
      const reason = (notification.metadata?.reason as string) ?? ''
      return reason
        ? t('notifications.messages.contentDeletedWithReason', { contentType, contentTitle, reason })
        : t('notifications.messages.contentDeleted', { contentType, contentTitle })
    }
    case 'ad': {
      const advertiserName = (notification.metadata?.advertiser_name as string) ?? ''
      const adTitle = (notification.metadata?.ad_title as string) ?? ''
      return advertiserName
        ? t('notifications.messages.adNotification', { advertiserName, adTitle })
        : t('notifications.messages.adNotificationGeneric')
    }
    default:
      return t('notifications.messages.unknown')
  }
}

/**
 * Returns a group key for notification date grouping in local timezone:
 * - "today" — same calendar day as now
 * - "yesterday" — previous calendar day
 * - "YYYY-MM-DD" — older; use for section header formatted as DD.MM
 */
export function getNotificationCategory(createdAt: string): string {
  const now = new Date()
  const d = new Date(createdAt)

  const today = dateToLocalDateKey(now)
  const notifDateKey = dateToLocalDateKey(d)

  if (notifDateKey === today) return 'today'
  const yesterday = dateToLocalDateKey(new Date(now.getTime() - 24 * 60 * 60 * 1000))
  if (notifDateKey === yesterday) return 'yesterday'
  return notifDateKey
}

function dateToLocalDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Format a date key (YYYY-MM-DD) as DD.MM for section headers */
export function formatNotificationDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-')
  if (!d || !m) return dateKey
  return `${d}.${m}`
}

export function getNotificationNavigationPath(notification: Notification): string {
  // Используем realmSlug только если он существует, иначе не добавляем префикс
  const realmPrefix = notification.realmSlug ? `/${notification.realmSlug}` : ''
  
  switch (notification.type) {
    case 'comment':
    case 'comment_reply':
      if (notification.article?.id && notification.comment?.id) {
        return `${realmPrefix}/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) return `${realmPrefix}/community/articles/${notification.article.id}`
      return `${realmPrefix}/community/articles`
      
    case 'article_like':
    case 'article_published':
    case 'article_added_to_collection':
      if (notification.article?.id) return `${realmPrefix}/community/articles/${notification.article.id}`
      return `${realmPrefix}/community/articles`
      
    case 'comment_like':
      if (notification.article?.id && notification.comment?.id) {
        return `${realmPrefix}/community/articles/${notification.article.id}#comment-${notification.comment.id}`
      }
      if (notification.article?.id) return `${realmPrefix}/community/articles/${notification.article.id}`
      return `${realmPrefix}/community/articles`
      
    case 'follow':
      if (notification.actor?.id) return `${realmPrefix}/profile/${notification.actor.id}`
      return `${realmPrefix}/community`
      
    case 'system_announcement':
      // Для системных уведомлений всегда используем /community/notifications без префикса realm
      return '/community/notifications'
      
    case 'post_comment':
      if (notification.post?.id && notification.comment?.id) {
        return `${realmPrefix}/community/posts/${notification.post.id}#comment-${notification.comment.id}`
      }
      if (notification.post?.id) return `${realmPrefix}/community/posts/${notification.post.id}`
      return `${realmPrefix}/community/posts`
      
    case 'post_reaction':
    case 'blog_new_post':
      if (notification.post?.id) return `${realmPrefix}/community/posts/${notification.post.id}`
      return `${realmPrefix}/community/posts`
      
    case 'discussion_reply':
    case 'discussion_reply_accepted':
    case 'discussion_mention':
      if (notification.discussion?.id && notification.comment?.id) {
        return `${realmPrefix}/community/discussions/${notification.discussion.id}#comment-${notification.comment.id}`
      }
      if (notification.discussion?.id) return `${realmPrefix}/community/discussions/${notification.discussion.id}`
      return `${realmPrefix}/community/discussions`
      
    case 'poll_ended':
      return `${realmPrefix}/community`
    case 'ad': {
      const linkUrl = (notification.metadata?.link_url as string) ?? ''
      return linkUrl || '/community/notifications'
    }
    default:
      return `${realmPrefix}/community`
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
    case 'article_added_to_collection':
      return 'notifications.action.viewArticle'
    case 'follow':
      return 'notifications.action.viewProfile'
    case 'system_announcement':
      return 'notifications.action.viewNotification'
    case 'post_comment':
    case 'post_reaction':
    case 'blog_new_post':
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
