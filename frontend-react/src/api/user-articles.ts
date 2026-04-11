/**
 * Оптимизированные API функции для получения статей пользователя
 * Созданы с использованием Supabase MCP для чистого и структурированного подхода
 */

import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import type { Article } from '@/types/article'

// Интерфейсы для новых RPC функций
export interface UserArticle {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  preview_image: string | null
  tags: string[]
  difficulty: string | null
  likes_count: number
  dislikes_count: number
  views: number
  published_at: string | null
  created_at: string
  updated_at: string
  read_time_minutes: number | null
  category: string | null
  reaction_counts: Record<string, number>
  publication_type: string
  comments_count: number
  realm_id: string
  author_id: string
  author_username: string | null
  author_avatar_url: string | null
  author_tag: string | null
  user_reaction: string | null
}

export interface UserArticlesStats {
  total_articles: number
  published_articles: number
  draft_articles: number
  total_views: number
  total_likes: number
  total_dislikes: number
  total_comments: number
  total_reactions: Record<string, number>
}

export interface GetUserArticlesOptions {
  /** Realm ID для фильтрации (null = все realm) */
  realmId?: string | null
  /** Количество записей (по умолчанию 50) */
  limit?: number
  /** Смещение для пагинации (по умолчанию 0) */
  offset?: number
  /** Включать черновики (по умолчанию false) */
  includeDrafts?: boolean
}

/**
 * Получить статьи пользователя с полной информацией
 */
export async function getUserArticles(
  userId: string,
  options: GetUserArticlesOptions = {}
): Promise<UserArticle[]> {
  try {
    console.log('[getUserArticles API] Starting with:', { userId, options });
    
    const { data, error } = await supabase.rpc('get_user_articles', {
      p_user_id: userId,
      p_realm_id: options.realmId || null,
      p_limit: options.limit || 50,
      p_offset: options.offset || 0,
      p_include_drafts: options.includeDrafts || false
    })

    if (error) {
      logger.error('[getUserArticles] Error:', error)
      console.error('[getUserArticles API] RPC Error:', error);
      throw error
    }

    const articles = data || []
    console.log('[getUserArticles API] Got articles from RPC:', { count: articles.length });
    logger.debug('[getUserArticles] Success:', { 
      userId, 
      realmId: options.realmId,
      count: articles.length 
    })

    return articles
  } catch (error) {
    logger.error('[getUserArticles] Unexpected error:', error)
    console.error('[getUserArticles API] Unexpected error:', error);
    throw error
  }
}

/**
 * Получить статистику статей пользователя
 */
export async function getUserArticlesStats(
  userId: string,
  realmId?: string | null,
  includeDrafts: boolean = false
): Promise<UserArticlesStats> {
  try {
    const { data, error } = await supabase.rpc('get_user_articles_stats', {
      p_user_id: userId,
      p_realm_id: realmId || null,
      p_include_drafts: includeDrafts
    })

    if (error) {
      logger.error('[getUserArticlesStats] Error:', error)
      throw error
    }

    const stats = data?.[0] || {
      total_articles: 0,
      published_articles: 0,
      draft_articles: 0,
      total_views: 0,
      total_likes: 0,
      total_dislikes: 0,
      total_comments: 0,
      total_reactions: {}
    }

    logger.debug('[getUserArticlesStats] Success:', { 
      userId, 
      realmId,
      stats 
    })

    return stats
  } catch (error) {
    logger.error('[getUserArticlesStats] Unexpected error:', error)
    throw error
  }
}

/**
 * Трансформирует UserArticle в стандартный Article формат
 */
export function transformUserArticle(userArticle: UserArticle): Article {
  return {
    id: userArticle.id,
    title: userArticle.title,
    excerpt: userArticle.excerpt,
    content: userArticle.content,
    contentJSON: null, // Можно добавить парсинг если нужно
    previewImage: userArticle.preview_image || undefined,
    tags: userArticle.tags,
    difficulty: userArticle.difficulty as any || 'medium',
    likes: userArticle.likes_count,
    dislikes: userArticle.dislikes_count,
    views: userArticle.views,
    publishedAt: userArticle.published_at || undefined,
    createdAt: userArticle.created_at,
    updatedAt: userArticle.updated_at,
    readTimeMinutes: Math.round(userArticle.read_time_minutes || 1),
    category: userArticle.category || undefined,
    reactionsCount: Object.values(userArticle.reaction_counts).reduce((sum, count) => sum + count, 0),
    commentsCount: userArticle.comments_count,
    userReaction: userArticle.user_reaction,
    reaction_counts: userArticle.reaction_counts,
    isBookmarked: false, // Будет загружено отдельно
    status: userArticle.published_at ? 'published' : 'draft',
    realmId: userArticle.realm_id,
    author: {
      id: userArticle.author_id,
      username: userArticle.author_username || '',
      avatar_url: userArticle.author_avatar_url || undefined,
      tag: userArticle.author_tag || undefined
    },
    publicationType: userArticle.publication_type as any,
    hubs: undefined // Можно добавить если нужно
  }
}

/**
 * Получить статьи пользователя в стандартном формате Article
 */
export async function getUserArticlesFormatted(
  userId: string,
  options: GetUserArticlesOptions = {}
): Promise<Article[]> {
  console.log('[getUserArticlesFormatted API] Starting with:', { userId, options });
  
  const userArticles = await getUserArticles(userId, options)
  console.log('[getUserArticlesFormatted API] Got user articles:', { count: userArticles.length });
  
  const transformed = userArticles
    .map(article => {
      try {
        return transformUserArticle(article)
      } catch (error) {
        logger.error('[getUserArticlesFormatted] Transform error:', { 
          articleId: article.id, 
          error 
        })
        return null
      }
    })
    .filter((article): article is Article => article !== null)
    
  console.log('[getUserArticlesFormatted API] Transformed articles:', { count: transformed.length });
  return transformed
}

/**
 * Получить полную информацию о статьях пользователя (статьи + статистика)
 */
export async function getUserArticlesComplete(
  userId: string,
  options: GetUserArticlesOptions = {}
): Promise<{
  articles: Article[]
  stats: UserArticlesStats
}> {
  const [articles, stats] = await Promise.all([
    getUserArticlesFormatted(userId, options),
    getUserArticlesStats(userId, options.realmId, options.includeDrafts || false)
  ])

  return {
    articles,
    stats
  }
}
