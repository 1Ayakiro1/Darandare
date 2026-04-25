import type { RealmSlug } from '@/lib/realms'

export type NotificationType =
  | 'comment'
  | 'comment_reply'
  | 'follow'
  | 'article_published'
  | 'article_like'
  | 'comment_like'
  | 'article_added_to_collection'
  | 'post_comment'
  | 'post_reaction'
  | 'blog_new_post'
  | 'discussion_reply'
  | 'discussion_reply_accepted'
  | 'discussion_mention'
  | 'poll_ended'
  | 'system_announcement'
  | 'user_banned'
  | 'content_deleted'
  | 'ad'

/** All valid notification types (for URL param validation). */
export const NOTIFICATION_TYPES: NotificationType[] = [
  'comment',
  'comment_reply',
  'follow',
  'article_published',
  'article_like',
  'comment_like',
  'article_added_to_collection',
  'post_comment',
  'post_reaction',
  'blog_new_post',
  'discussion_reply',
  'discussion_reply_accepted',
  'discussion_mention',
  'poll_ended',
  'system_announcement',
  'user_banned',
  'content_deleted',
  'ad',
]

export type NotificationCategory = 'today' | 'this-week' | 'earlier'

export interface Notification {
  id: string
  type: NotificationType
  /** Realm UUID this notification belongs to (IT, Science, Life); null for system/global notifications */
  realmId?: string | null
  /** Realm slug for navigation and badges; null for system/global notifications */
  realmSlug?: RealmSlug | null
  actor: {
    id: string
    username: string
    avatar?: string | null
  }
  article?: {
    id: string
    title: string
  } | null
  comment?: {
    id: string
    text: string
  } | null
  post?: {
    id: string
    title?: string
    content?: string
  } | null
  discussion?: {
    id: string
    title: string
  } | null
  isRead: boolean
  readAt?: string | null
  metadata?: {
    threshold?: number
    likesCount?: number
    [key: string]: any
  } | null
  createdAt: string
  // Computed fields for UI
  message?: string
  meta?: string
  actionLabel?: string
  category?: NotificationCategory
}


