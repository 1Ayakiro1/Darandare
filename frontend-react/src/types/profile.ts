import type { Article } from '@/types/article'
import type { Post } from '@/types/post'
import type { Discussion } from '@/types/discussion'

/**
 * Minimal author shape for UserCardPopover trigger (article/post/discussion/comment author).
 * Use id or uuid for profile link and API; avatar can be from avatar_url in some APIs.
 */
export interface AuthorRef {
  id?: string
  uuid?: string
  username: string
  nickname?: string
  tag?: string
  avatar?: string
}

/**
 * Profile stats returned with initial profile load. Used for tab badges without loading full lists.
 * All counts are realm-scoped when realmId is provided.
 */
export interface ProfileStats {
  publishedArticles: number
  totalLikes: number
  /** Unified comment count: article comments + post comments + discussion replies (realm-scoped). */
  totalComments: number
  followers: number
  following: number
  /** Total posts by user in current realm */
  postsCount?: number
  /** Total discussions by user in current realm */
  discussionsCount?: number
  /** Not returned in profile API; for gamification use getBookmarksCount() when viewing own profile. */
  bookmarksCount?: number
}

export interface ProfileHighlights {
  tags: string[]
  recentArticleCount: number
}

export type ProfileCommentTargetType = 'article' | 'post' | 'discussion'

/** Single comment/reply for profile "Comments" tab; target can be article, post, or discussion. */
export interface ProfileUnifiedComment {
  id: string
  targetType: ProfileCommentTargetType
  targetId: string
  targetTitle: string
  targetPath: string
  createdAt: string
  text: string
}

export interface ProfileComment {
  id: string
  text: string
  createdAt: string
  article: {
    id: string
    title: string
  }
}

export interface ProfileBookmark {
  id: string
  createdAt: string
  article: {
    id: string
    title: string
    excerpt?: string | null
    previewImage?: string | null
  }
}

/** Profile user; API may return camelCase or snake_case. Prefer avatarUrl/coverImageUrl. */
export interface ProfileUser {
  id: number
  uuid?: string
  username: string
  nickname?: string
  tag?: string
  bio?: string | null
  memberSince: string
  avatarUrl?: string | null
  coverImageUrl?: string | null
  role?: string
  location?: string | null
  website?: string | null
  promo_enabled?: boolean
  promo_title?: string | null
  promo_description?: string | null
  promo_link_url?: string | null
  promo_banner_url?: string | null
  /** Legacy / API snake_case variants */
  avatar?: string | null
  avatar_url?: string | null
  cover_image?: string | null
  cover_url?: string | null
  photo_url?: string | null
  banner_url?: string | null
  coverImage?: string | null
}

export interface UserProfile {
  user: ProfileUser
  stats: ProfileStats
  highlights: ProfileHighlights
  articles: Article[]
  comments: ProfileComment[]
  bookmarks: ProfileBookmark[]
}

