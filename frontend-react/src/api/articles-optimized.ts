/**
 * Оптимизированная версия API для работы с обновленной базой данных
 * Включает кеширование и улучшенную обработку ошибок
 */

import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type { Article, ArticleQueryParams } from './articles';

// Локальные типы для избежания циклических зависимостей
interface ArticlesResponse {
  data: Article[];
  total: number;
}

// Кеши для оптимизации
const articleCache = new Map<string, { data: Article; timestamp: number }>();
const searchCache = new Map<string, { data: ArticlesResponse; timestamp: number }>();

const CACHE_TTL = {
  ARTICLE: 5 * 60 * 1000, // 5 минут для статьи
  SEARCH: 2 * 60 * 1000, // 2 минуты для поиска
};

// Очистка старого кеша
const cleanCache = () => {
  const now = Date.now();
  
  for (const [key, value] of articleCache.entries()) {
    if (now - value.timestamp > CACHE_TTL.ARTICLE) {
      articleCache.delete(key);
    }
  }
  
  for (const [key, value] of searchCache.entries()) {
    if (now - value.timestamp > CACHE_TTL.SEARCH) {
      searchCache.delete(key);
    }
  }
};

// Выполняем очистку кеша каждую минуту
setInterval(cleanCache, 60 * 1000);

/**
 * Оптимизированное получение статей с кешированием
 */
export async function getArticlesOptimized(params?: ArticleQueryParams): Promise<ArticlesResponse> {
  const cacheKey = JSON.stringify(params || {});
  
  // Проверяем кеш
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL.SEARCH) {
    logger.debug('[getArticlesOptimized] Cache hit');
    return cached.data;
  }

  const page = params?.page || 1;
  const pageSize = params?.pageSize || 10;
  const sort = params?.sort || 'newest';
  const search = params?.search?.trim();
  const category = params?.category?.trim();
  const authorId = params?.authorId?.trim();
  const language = params?.language?.trim();
  const realmId = params?.realmId?.trim();

  try {
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id;

    // Оптимизированный вызов RPC с полными параметрами
    const { data, error, count } = await supabase.rpc('search_articles', {
      p_search: search || null,
      p_category: category || null,
      p_author_id: authorId || null,
      p_language: language || null,
      p_difficulty: params?.difficulty === 'all' ? null : params?.difficulty,
      p_tags: params?.tags?.length ? params.tags : null,
      p_published_from: params?.publishedFrom || null,
      p_published_to: params?.publishedTo || null,
      p_min_read_minutes: params?.minReadMinutes || null,
      p_min_reactions: params?.minReactions || null,
      p_min_views: params?.minViews || null,
      p_sort: sort === 'newest' ? 'published_at_desc' : 
              sort === 'popular' ? 'likes_desc' : 
              sort === 'views_desc' ? 'views_desc' : 
              sort === 'oldest' ? 'published_at_asc' : 'published_at_desc',
      p_skip: (page - 1) * pageSize,
      p_take: pageSize,
      p_user_id: userId || null,
      p_hub_ids: params?.hubIds?.map(id => id) || null,
      p_include_content: false, // Не включаем контент для списков
      p_realm_id: realmId || null,
      p_all_realms: params?.searchAllRealms || false
    });

    if (error) {
      logger.error('[getArticlesOptimized] RPC error:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      const emptyResult = { data: [], total: 0 };
      searchCache.set(cacheKey, { data: emptyResult, timestamp: Date.now() });
      return emptyResult;
    }

    // Трансформируем данные с улучшенной обработкой ошибок
    const articles = data.map((item: any) => {
      try {
        return transformArticleOptimized(item, userId);
      } catch (e) {
        logger.error('[getArticlesOptimized] Transform failed:', { id: item?.id, error: e });
        return null;
      }
    }).filter(Boolean) as Article[];

    const result = {
      data: articles,
      total: count || articles.length,
    };

    // Сохраняем в кеш
    searchCache.set(cacheKey, { data: result, timestamp: Date.now() });

    logger.debug('[getArticlesOptimized] Success:', { 
      count: articles.length, 
      total: result.total,
      cacheSize: searchCache.size 
    });

    return result;
  } catch (error) {
    logger.error('[getArticlesOptimized] Error:', error);
    throw error;
  }
}

/**
 * Оптимизированное получение одной статьи с кешированием
 */
export async function getArticleOptimized(
  id: string,
  options?: { realmId?: string | null }
): Promise<Article> {
  const cacheKey = `${id}_${options?.realmId || 'default'}`;
  
  // Проверяем кеш
  const cached = articleCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL.ARTICLE) {
    logger.debug('[getArticleOptimized] Cache hit');
    return cached.data;
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id;

    // Нормализация UUID
    const normalizeId = (rawId: string): string => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const uuidNoDashesRegex = /^[0-9a-f]{32}$/i;
      
      if (uuidRegex.test(rawId)) return rawId;
      if (uuidNoDashesRegex.test(rawId)) {
        return rawId.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
      }
      throw new Error(`Invalid UUID format: ${rawId}`);
    };

    const articleId = normalizeId(id);

    // Используем оптимизированную RPC функцию
    const { data, error } = await supabase.rpc('get_article_with_details', {
      p_article_id: articleId,
      p_user_id: userId,
      p_increment_views: false,
      p_realm_id: options?.realmId || null,
    });

    if (error) {
      logger.warn('[getArticleOptimized] RPC failed, using fallback:', error);
      
      // Улучшенный фоллбэк с JOIN
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('articles')
        .select(`
          *,
          author:profiles!articles_author_id_fkey (
            id, username, tag, avatar_url, bio
          )
        `)
        .eq('id', articleId)
        .maybeSingle();

      if (fallbackError || !fallbackData) {
        throw new Error('Article not found');
      }

      const article = transformArticleOptimized(fallbackData, userId);
      
      // Сохраняем в кеш
      articleCache.set(cacheKey, { data: article, timestamp: Date.now() });
      
      return article;
    }

    if (!data || data.length === 0) {
      throw new Error('Article not found');
    }

    const article = transformArticleOptimized(data[0], userId);
    
    // Сохраняем в кеш
    articleCache.set(cacheKey, { data: article, timestamp: Date.now() });

    return article;
  } catch (error) {
    logger.error('[getArticleOptimized] Error:', error);
    throw error;
  }
}

/**
 * Оптимизированная трансформация статьи
 */
function transformArticleOptimized(raw: any, _userId?: string): Article {
  // Упрощенная обработка контента
  const { content, contentJSON, blockNoteBlocks } = normalizeArticleContentOptimized(
    raw.content || ''
  );

  // Упрощенная обработка автора
  const author = typeof raw.author === 'object' && raw.author !== null
    ? raw.author
    : {
        id: raw.author_id,
        username: raw.author_username || '',
        tag: raw.author_tag || '',
        avatar_url: raw.author_avatar_url || null,
        bio: raw.author_bio || null,
      };

  const publishedAt = raw.published_at ? new Date(raw.published_at).toISOString() : undefined;

  return {
    id: String(raw.id),
    title: raw.title || '',
    content,
    contentJSON,
    blockNoteBlocks,
    excerpt: raw.excerpt || raw.summary || '',
    author: {
      id: author.id,
      uuid: typeof author.id === 'string' ? author.id : undefined,
      username: author.username,
      tag: author.tag || '',
      avatar_url: author.avatar_url,
      bio: author.bio,
    },
    previewImage: raw.preview_image || null,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    difficulty: raw.difficulty || 'medium',
    likes: raw.likes_count || 0,
    dislikes: raw.dislikes_count || 0,
    views: raw.views || 0,
    createdAt: raw.created_at || new Date().toISOString(),
    updatedAt: raw.updated_at || new Date().toISOString(),
    publishedAt,
    category: raw.category || null,
    readTimeMinutes: raw.read_time_minutes || 0,
    reactionsCount: (raw.likes_count || 0) + (raw.dislikes_count || 0),
    commentsCount: raw.comments_count || 0,
    userReaction: raw.user_reaction || null,
    reaction_counts: raw.reaction_counts || {},
    isBookmarked: false,
    status: raw.published_at ? 'published' : 'draft',
    hubs: Array.isArray(raw.hubs) ? raw.hubs : [],
    publicationType: raw.publication_type || 'article',
    realmId: raw.realm_id || null,
  };
}

/**
 * Упрощенная нормализация контента
 */
function normalizeArticleContentOptimized(rawContent: any): {
  content: any;
  contentJSON: any;
  blockNoteBlocks: any[];
} {
  let content = '';
  let contentJSON = null;
  let blockNoteBlocks: any[] = [];

  if (typeof rawContent === 'string') {
    try {
      const parsed = JSON.parse(rawContent);
      if (parsed?.format === 'blocknote') {
        blockNoteBlocks = parsed.blocks || [];
      } else if (parsed?.type === 'doc') {
        contentJSON = parsed;
      } else if (Array.isArray(parsed)) {
        blockNoteBlocks = parsed; // Предполагаем BlockNote
      }
      content = rawContent;
    } catch {
      content = rawContent; // HTML fallback
    }
  } else if (rawContent?.format === 'blocknote') {
    blockNoteBlocks = rawContent.blocks || [];
    content = JSON.stringify(rawContent);
  } else if (rawContent?.type === 'doc') {
    contentJSON = rawContent;
    content = JSON.stringify(rawContent);
  }

  return { content, contentJSON, blockNoteBlocks };
}

/**
 * Инвалидация кеша для статьи
 */
export function invalidateArticleCache(id: string, realmId?: string | null): void {
  const cacheKey = `${id}_${realmId || 'default'}`;
  articleCache.delete(cacheKey);
  logger.debug('[invalidateArticleCache] Cache cleared for:', cacheKey);
}

/**
 * Инвалидация кеша поиска
 */
export function invalidateSearchCache(): void {
  searchCache.clear();
  logger.debug('[invalidateSearchCache] Search cache cleared');
}

/**
 * Получение статистики кеша
 */
export function getCacheStats() {
  return {
    articleCache: {
      size: articleCache.size,
      keys: Array.from(articleCache.keys()),
    },
    searchCache: {
      size: searchCache.size,
      keys: Array.from(searchCache.keys()).slice(0, 10), // Первые 10 ключей
    },
  };
}
