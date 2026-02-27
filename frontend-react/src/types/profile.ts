import type { Article } from '@/types/article'
import type { Post } from '@/types/post'
import type { Discussion } from '@/types/discussion'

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
  /** Total bookmarks by user in current realm (articles only). */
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

export interface UserProfile {
  user: {
    id: number
    uuid?: string // UUID для навигации к профилю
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
  }
  stats: ProfileStats
  highlights: ProfileHighlights
  articles: Article[]
  comments: ProfileComment[]
  bookmarks: ProfileBookmark[]
}


