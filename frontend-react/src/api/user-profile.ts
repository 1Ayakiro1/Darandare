/**
 * Единый API для всех данных профиля пользователя
 * Использует оптимизированные RPC функции для статей, постов и обсуждений
 */

import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import type { Article } from '@/types/article'
import type { Discussion } from '@/types/discussion'

// Типы для блогов
export interface UserBlog {
  id: string
  name: string
  description: string
  created_at: string
  updated_at: string
  views: number
  subscribers_count: number
  realm_id: string
  owner_id: string
  owner_username: string | null
  owner_avatar_url: string | null
  owner_tag: string | null
  is_private: boolean
  allow_comments: boolean
  allow_subscriptions: boolean
}

export interface UserBlogsStats {
  total_blogs: number
  public_blogs: number
  private_blogs: number
  total_subscribers: number
  total_views: number
}

// Типы для обсуждений
export interface UserDiscussion {
  id: string
  title: string
  content: string
  created_at: string
  updated_at: string
  published_at: string | null
  views: number
  likes_count: number
  dislikes_count: number
  replies_count: number
  realm_id: string
  author_id: string
  author_username: string | null
  author_avatar_url: string | null
  author_tag: string | null
  user_reaction: string | null
  reaction_counts: Record<string, number>
  is_pinned: boolean
  is_locked: boolean
}

export interface UserDiscussionsStats {
  total_discussions: number
  published_discussions: number
  draft_discussions: number
  total_views: number
  total_likes: number
  total_dislikes: number
  total_replies: number
  total_reactions: Record<string, number>
}

// Общие опции
export interface GetUserContentOptions {
  realmId?: string | null
  limit?: number
  offset?: number
  includeDrafts?: boolean
}

// Статьи (импорт из user-articles.ts)
import {
  getUserArticles,
  getUserArticlesFormatted,
  getUserArticlesStats,
  getUserArticlesComplete,
  type UserArticle,
  type UserArticlesStats,
  type GetUserArticlesOptions
} from './user-articles'

// Реэкспорт для внешнего использования
export {
  getUserArticles,
  getUserArticlesFormatted,
  getUserArticlesStats,
  getUserArticlesComplete,
  type UserArticle,
  type UserArticlesStats,
  type GetUserArticlesOptions
}

// Блоги
export async function getUserBlogs(
  userId: string,
  options: GetUserContentOptions = {}
): Promise<UserBlog[]> {
  try {
    console.log('[getUserBlogs API] Starting with:', { userId, options });
    
    const { data, error } = await supabase.rpc('get_user_blogs', {
      p_user_id: userId,
      p_realm_id: options.realmId || null,
      p_limit: options.limit || 50,
      p_offset: options.offset || 0,
      p_include_drafts: options.includeDrafts || false
    })

    if (error) {
      logger.error('[getUserBlogs] Error:', error)
      console.error('[getUserBlogs API] RPC Error:', error);
      throw error
    }

    const blogs = data || []
    console.log('[getUserBlogs API] Got blogs from RPC:', { count: blogs.length });
    logger.debug('[getUserBlogs] Success:', { 
      userId, 
      realmId: options.realmId,
      count: blogs.length 
    })

    return blogs
  } catch (error) {
    logger.error('[getUserBlogs] Unexpected error:', error)
    console.error('[getUserBlogs API] Unexpected error:', error);
    throw error
  }
}

export async function getUserBlogsStats(
  userId: string,
  realmId?: string | null,
  includeDrafts: boolean = false
): Promise<UserBlogsStats> {
  try {
    const { data, error } = await supabase.rpc('get_user_blogs_stats', {
      p_user_id: userId,
      p_realm_id: realmId || null,
      p_include_drafts: includeDrafts
    })

    if (error) {
      logger.error('[getUserBlogsStats] Error:', error)
      throw error
    }

    const stats = data?.[0] || {
      total_blogs: 0,
      public_blogs: 0,
      private_blogs: 0,
      total_subscribers: 0,
      total_views: 0
    }

    logger.debug('[getUserBlogsStats] Success - stats:', stats)
    return stats
  } catch (error) {
    logger.error('[getUserBlogsStats] Unexpected error:', error)
    throw error
  }
}

export async function getUserBlogsComplete(
  userId: string,
  options: GetUserContentOptions = {}
): Promise<{
  blogs: UserBlog[]
  stats: UserBlogsStats
}> {
  const [blogs, stats] = await Promise.all([
    getUserBlogs(userId, options),
    getUserBlogsStats(userId, options.realmId, options.includeDrafts || false)
  ])

  return {
    blogs,
    stats
  }
}

// Обсуждения
export async function getUserDiscussions(
  userId: string,
  options: GetUserContentOptions = {}
): Promise<UserDiscussion[]> {
  try {
    const { data, error } = await supabase.rpc('get_user_discussions', {
      p_user_id: userId,
      p_realm_id: options.realmId || null,
      p_limit: options.limit || 50,
      p_offset: options.offset || 0,
      p_include_drafts: options.includeDrafts || false
    })

    if (error) {
      logger.error('[getUserDiscussions] Error:', error)
      throw error
    }

    logger.debug('[getUserDiscussions] Success - discussions count:', data?.length || 0)
    return data || []
  } catch (error) {
    logger.error('[getUserDiscussions] Unexpected error:', error)
    throw error
  }
}

export async function getUserDiscussionsStats(
  userId: string,
  realmId?: string | null,
  includeDrafts: boolean = false
): Promise<UserDiscussionsStats> {
  try {
    const { data, error } = await supabase.rpc('get_user_discussions_stats', {
      p_user_id: userId,
      p_realm_id: realmId || null,
      p_include_drafts: includeDrafts
    })

    if (error) {
      logger.error('[getUserDiscussionsStats] Error:', error)
      throw error
    }

    const stats = data?.[0] || {
      total_discussions: 0,
      published_discussions: 0,
      draft_discussions: 0,
      total_views: 0,
      total_likes: 0,
      total_dislikes: 0,
      total_replies: 0,
      total_reactions: {}
    }

    logger.debug('[getUserDiscussionsStats] Success - stats:', stats)
    return stats
  } catch (error) {
    logger.error('[getUserDiscussionsStats] Unexpected error:', error)
    throw error
  }
}

export function transformUserDiscussion(userDiscussion: UserDiscussion): Discussion {
  return {
    id: userDiscussion.id,
    author_id: userDiscussion.author_id,
    author: {
      id: userDiscussion.author_id,
      username: userDiscussion.author_username || '',
      tag: userDiscussion.author_tag || null,
      avatar_url: userDiscussion.author_avatar_url || null,
      role: 'user'
    },
    title: userDiscussion.title,
    content: userDiscussion.content,
    tags: [],
    type: 'discussion',
    status: userDiscussion.is_locked ? 'closed' : 'open',
    accepted_reply_id: null,
    is_pinned: userDiscussion.is_pinned,
    likes_count: userDiscussion.likes_count,
    dislikes_count: userDiscussion.dislikes_count,
    replies_count: userDiscussion.replies_count,
    views: userDiscussion.views,
    last_reply_at: null,
    published_at: userDiscussion.published_at || new Date().toISOString(),
    created_at: userDiscussion.created_at,
    updated_at: userDiscussion.updated_at,
    category_id: null,
    user_reaction: userDiscussion.user_reaction || undefined,
    reaction_counts: userDiscussion.reaction_counts,
    realmId: userDiscussion.realm_id
  }
}

export async function getUserDiscussionsFormatted(
  userId: string,
  options: GetUserContentOptions = {}
): Promise<Discussion[]> {
  const userDiscussions = await getUserDiscussions(userId, options)
  return userDiscussions.map(transformUserDiscussion)
}

export async function getUserDiscussionsComplete(
  userId: string,
  options: GetUserContentOptions = {}
): Promise<{
  discussions: Discussion[]
  stats: UserDiscussionsStats
}> {
  const [discussions, stats] = await Promise.all([
    getUserDiscussionsFormatted(userId, options),
    getUserDiscussionsStats(userId, options.realmId, options.includeDrafts || false)
  ])

  return {
    discussions,
    stats
  }
}

// Единая функция для всех данных профиля
export async function getUserProfileComplete(
  userId: string,
  options: GetUserContentOptions = {}
): Promise<{
  articles: {
    items: Article[]
    stats: import('./user-articles').UserArticlesStats
  }
  blogs: {
    items: UserBlog[]
    stats: UserBlogsStats
  }
  discussions: {
    items: Discussion[]
    stats: UserDiscussionsStats
  }
}> {
  const [articlesData, blogsData, discussionsData] = await Promise.all([
    getUserArticlesComplete(userId, options),
    getUserBlogsComplete(userId, options),
    getUserDiscussionsComplete(userId, options)
  ])

  return {
    articles: {
      items: articlesData.articles,
      stats: articlesData.stats
    },
    blogs: {
      items: blogsData.blogs,
      stats: blogsData.stats
    },
    discussions: {
      items: discussionsData.discussions,
      stats: discussionsData.stats
    }
  }
}

// Единая статистика
export async function getUserProfileStats(
  userId: string,
  realmId?: string | null,
  includeDrafts: boolean = false
): Promise<{
  articles: import('./user-articles').UserArticlesStats
  blogs: UserBlogsStats
  discussions: UserDiscussionsStats
}> {
  const [articlesStats, blogsStats, discussionsStats] = await Promise.all([
    getUserArticlesStats(userId, realmId, includeDrafts),
    getUserBlogsStats(userId, realmId, includeDrafts),
    getUserDiscussionsStats(userId, realmId, includeDrafts)
  ])

  return {
    articles: articlesStats,
    blogs: blogsStats,
    discussions: discussionsStats
  }
}
