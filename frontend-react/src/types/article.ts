export interface Author {
  id: number | string // Может быть UUID (string) или числовой ID
  username: string
  tag?: string
  avatar_url?: string
  coverImage?: string
  coverImageUrl?: string
  bio?: string
}

export interface Article {
  // id - это строковое представление числового Strapi id (для роутов)
  id: string
  title: string
  content: string // HTML для обратной совместимости
  contentJSON?: any // Slate JSON для использования с TipTap
  blockNoteBlocks?: any[] // BlockNote blocks
  excerpt?: string
  author: {
    id: number | string // Может быть UUID (string) или числовой ID
    uuid?: string // UUID для навигации к профилю
    username: string
    tag?: string
    avatar_url?: string
    coverImage?: string
    coverImageUrl?: string
    bio?: string
  }
  tags: string[]
  createdAt: string
  updatedAt?: string
  status: 'draft' | 'published' | 'archived'
  likes?: number
  dislikes?: number
  commentsCount?: number
  /** Current user's reaction code (e.g. 'like', 'fire'). Phase 1: global codes. */
  userReaction?: string | null
  /** Per-code counts from reaction_types (e.g. { like: 5, fire: 2 }) */
  reaction_counts?: Record<string, number>
  isBookmarked?: boolean
  previewImage?: string
  previewImageId?: number | null
  difficulty?: string
  author_id?: number
  views?: number
  publishedAt?: string
  category?: string
  language?: string
  readTimeMinutes?: number
  reactionsCount?: number
  /** Hubs (topics) this article belongs to */
  hubs?: { id: string; name: string; slug: string }[]
  /** Content format: article, tutorial, discuss, news */
  publicationType?: PublicationType
  /** Realm UUID (IT / Science / Life); set when search returns realm_id */
  realmId?: string | null
  /** Moderation status: approved, pending_review, rejected, deleted */
  moderationStatus?: string

  /** Legacy API / raw response fallbacks — prefer camelCase fields above */
  author_username?: string
  read_time_minutes?: number
  read_time?: number
  views_count?: number
  view_count?: number
  viewsCount?: number
  stats?: { views?: number }
  username?: string
}

export type PublicationType = 'article' | 'tutorial' | 'discuss' | 'news'

export interface ArticlesResponse {
  data: Article[]
  total: number
}

export interface CreateArticleRequest {
  title: string
  content: string
  excerpt?: string
  tags: string[]
  status: string
  preview_image?: number | null
  difficulty?: string
  publicationType?: PublicationType
}

export type ArticleDifficulty = 'beginner' | 'intermediate' | 'advanced'
export type ArticleSortOption = 'newest' | 'oldest' | 'popular' | 'views'

