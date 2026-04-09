/**
 * Comments API using Supabase REST API
 * Supabase API
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type { TrendingPeriod } from '@/api/articles';

function validateUuid(id: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const numericRegex = /^\d+$/;

  if (!id || typeof id !== 'string') {
    throw new Error(`Invalid ID: ${id}`);
  }

  if (uuidRegex.test(id) || numericRegex.test(id)) {
    return id;
  }

  throw new Error(`Invalid ID format: ${id}`);
}

export interface CommentAuthor {
  id: number | string; // Может быть UUID (string) или числовой ID
  username: string;
  avatar?: string;
  uuid?: string; // UUID для навигации к профилю
  tag?: string;
}

export interface Comment {
  id: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
  author: CommentAuthor;
  parentId?: string | null;
  likes?: number;
  dislikes?: number;
  userReaction?: string | null;
  reactionCounts?: Record<string, number>;
}

interface CommentMeta {
  total?: number;
  start?: number;
  limit?: number;
}

function transformComment(raw: any, _userId?: string): Comment {
  const author = typeof raw.author === 'object' && raw.author !== null
    ? raw.author
    : { id: raw.author_id, username: '', avatar: null };

  // author.id из Supabase - это UUID (строка)
  const authorId = author.id || raw.author_id;

  return {
    id: String(raw.id),
    text: raw.text || raw.content || '',
    createdAt: raw.created_at || new Date().toISOString(),
    updatedAt: raw.updated_at || undefined,
    author: {
      id: authorId, // UUID из базы данных
      uuid: typeof authorId === 'string' ? authorId : undefined, // Сохраняем UUID для навигации
      username: author.username || '',
      avatar: author.avatar_url || author.avatar || undefined,
      tag: author.tag || undefined,
    },
    parentId: raw.parent_id ? String(raw.parent_id) : null,
    likes: raw.likes_count || 0,
    dislikes: raw.dislikes_count || 0,
    userReaction: (raw.user_reaction as string) || null,
    reactionCounts:
      typeof raw.reaction_counts === 'object' && raw.reaction_counts !== null
        ? (raw.reaction_counts as Record<string, number>)
        : undefined,
  };
}

/**
 * Получить комментарии к статье
 */
export async function getArticleComments(
  articleId: string,
  options: { start?: number; limit?: number } = {}
): Promise<{ comments: Comment[]; meta: CommentMeta }> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const skip = options.start || 0;
    const take = options.limit || 1000;

    const { data, error } = await supabase
      .from('comments')
      .select(`
        *,
        author:profiles!comments_author_id_fkey (
          id,
          username,
          avatar_url,
          tag
        )
      `)
      .eq('article_id', validateUuid(articleId))
      .order('created_at', { ascending: true })
      .range(skip, skip + take - 1);

    if (error) {
      logger.error('Error fetching comments', error);
      throw error;
    }

    // Batch-fetch user reactions for all comments in ONE query (replaces N+1)
    const comments_raw = data || [];
    let reactionMap = new Map<string, string>();

    if (user && comments_raw.length > 0) {
      const commentIds = comments_raw.map((c: any) => c.id);
      const { data: reactions } = await supabase
        .from('comment_reactions')
        .select('comment_id, reaction')
        .in('comment_id', commentIds)
        .eq('user_id', user.id);

      if (reactions) {
        reactionMap = new Map(reactions.map((r: any) => [r.comment_id, r.reaction]));
      }
    }

    const commentsWithReactions = comments_raw.map((comment: any) => ({
      ...comment,
      user_reaction: reactionMap.get(comment.id) || null,
    }));

    const comments = commentsWithReactions.map((c: any) => transformComment(c, user?.id));

    return {
      comments,
      meta: {
        total: comments.length,
        start: skip,
        limit: take,
      },
    };
  } catch (error: any) {
    logger.error('Error in getArticleComments', error);
    throw error;
  }
}

/**
 * Создать комментарий
 */
export async function createComment(data: {
  articleId: string;
  text: string;
  parentId?: string | null;
}): Promise<Comment> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { data: comment, error } = await supabase
      .from('comments')
      .insert({
        // Некоторые схемы используют "content" как not-null; дублируем в оба поля на всякий случай
        text: data.text,
        content: data.text,
        article_id: validateUuid(data.articleId),
        author_id: user.id,
        parent_id: data.parentId ? validateUuid(data.parentId) : null,
      })
      .select(`
        *,
        author:profiles!comments_author_id_fkey (
          id,
          username,
          avatar_url,
          tag
        )
      `)
      .single();

    if (error) {
      logger.error('Error creating comment', error);
      throw error;
    }

    return transformComment(comment, user.id);
  } catch (error: any) {
    logger.error('Error in createComment', error);
    throw error;
  }
}

/**
 * Обновить комментарий
 */
export async function updateComment(
  id: string,
  data: { text: string }
): Promise<Comment> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Проверяем права доступа
    const { data: existingComment } = await supabase
      .from('comments')
      .select('author_id')
      .eq('id', validateUuid(id))
      .single();

    if (!existingComment) {
      throw new Error('Comment not found');
    }

    if (existingComment.author_id !== user.id) {
      throw new Error('You can only edit your own comments');
    }

    const { data: comment, error } = await supabase
      .from('comments')
      .update({ text: data.text })
      .eq('id', validateUuid(id))
      .select(`
        *,
        author:profiles!comments_author_id_fkey (
          id,
          username,
          avatar_url
        )
      `)
      .single();

    if (error) {
      logger.error('Error updating comment', error);
      throw error;
    }

    return transformComment(comment, user.id);
  } catch (error: any) {
    logger.error('Error in updateComment', error);
    throw error;
  }
}

/**
 * Удалить комментарий
 */
export async function deleteComment(id: string): Promise<boolean> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Проверяем права доступа
    const { data: existingComment } = await supabase
      .from('comments')
      .select('author_id')
      .eq('id', validateUuid(id))
      .single();

    if (!existingComment) {
      throw new Error('Comment not found');
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdminOrModerator = !!profile && ['admin', 'super_admin', 'moderator'].includes((profile as { role?: string }).role || '');

    if (existingComment.author_id !== user.id && !isAdminOrModerator) {
      throw new Error('You can only delete your own comments');
    }

    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', validateUuid(id));

    if (error) {
      logger.error('Error deleting comment', error);
      throw error;
    }

    return true;
  } catch (error: any) {
    logger.error('Error in deleteComment', error);
    throw error;
  }
}

/**
 * Toggle a reaction on a comment by code (e.g. 'heart', 'like', 'fire').
 * Returns updated Comment with reactionCounts and userReaction.
 */
export async function reactToComment(
  commentId: string,
  reactionCode: string
): Promise<Comment> {
  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Not authenticated');
    }

    const validatedCommentId = validateUuid(commentId);

    const { data: commentRow, error: fetchCommentError } = await supabase
      .from('comments')
      .select(
        `
        *,
        author:profiles!comments_author_id_fkey (
          id,
          username,
          avatar_url,
          tag
        )
        `
      )
      .eq('id', validatedCommentId)
      .maybeSingle();

    if (fetchCommentError || !commentRow) {
      logger.warn('Comment not found for reaction', fetchCommentError);
      return transformComment(
        {
          id: validatedCommentId,
          text: '',
          created_at: new Date().toISOString(),
          author: { id: user.id, username: user.email || '' },
          parent_id: null,
          likes_count: 0,
          dislikes_count: 0,
          user_reaction: reactionCode,
          reaction_counts: {},
        },
        user.id
      );
    }

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      'toggle_comment_reaction',
      {
        p_comment_id: validatedCommentId,
        p_user_id: user.id,
        p_reaction: reactionCode,
      }
    );

    if (!rpcError && rpcData) {
      const rpc = rpcData as {
        reaction_counts?: Record<string, number>;
        user_reaction?: string | null;
        likes_count?: number;
        dislikes_count?: number;
      };
      return transformComment(
        {
          ...commentRow,
          reaction_counts: rpc.reaction_counts ?? commentRow.reaction_counts ?? {},
          likes_count: rpc.likes_count ?? commentRow.likes_count ?? 0,
          dislikes_count: rpc.dislikes_count ?? commentRow.dislikes_count ?? 0,
          user_reaction: rpc.user_reaction ?? null,
        },
        user.id
      );
    }

    if (rpcError) {
      logger.warn('toggle_comment_reaction failed', rpcError);
    }

    const prev = (commentRow.user_reaction as string) || null;
    const counts: Record<string, number> =
      typeof commentRow.reaction_counts === 'object' && commentRow.reaction_counts
        ? { ...(commentRow.reaction_counts as Record<string, number>) }
        : {};
    if (prev) counts[prev] = Math.max(0, (counts[prev] ?? 1) - 1);
    if (prev !== reactionCode) counts[reactionCode] = (counts[reactionCode] ?? 0) + 1;
    const newLikes =
      (counts['like'] ?? 0) +
      (counts['fire'] ?? 0) +
      (counts['heart'] ?? 0) +
      (counts['think'] ?? 0) +
      (counts['celebrate'] ?? 0);
    const newDislikes = counts['dislike'] ?? 0;

    return transformComment(
      {
        ...commentRow,
        reaction_counts: counts,
        likes_count: newLikes,
        dislikes_count: newDislikes,
        user_reaction: prev === reactionCode ? null : reactionCode,
      },
      user.id
    );
  } catch (error: any) {
    logger.error('Error in reactToComment', error);
    throw error;
  }
}

const TOP_COMMENT_PERIOD_DAYS: Record<TrendingPeriod, number> = {
  day: 1,
  week: 7,
  month: 30,
  year: 365,
};

/**
 * Получить самый популярный комментарий за период (по лайкам).
 * Возвращает комментарий и данные статьи для перехода.
 */
export async function getTopComment(
  period: TrendingPeriod = 'week'
): Promise<{ comment: Comment; article: { id: string; title: string } } | null> {
  try {
    const days = TOP_COMMENT_PERIOD_DAYS[period];
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('comments')
      .select(
        `
        *,
        author:profiles!comments_author_id_fkey (
          id,
          username,
          avatar_url,
          tag
        ),
        article:articles!comments_article_id_fkey (
          id,
          title
        )
      `
      )
      .gte('created_at', since)
      .order('likes_count', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      logger.error('Error fetching top comment', error);
      return null;
    }

    if (!data || !data.article) {
      return null;
    }

    const article = data.article as { id: string; title: string };
    const comment = transformComment(data, undefined);

    return {
      comment,
      article: { id: String(article.id), title: article.title || '' },
    };
  } catch (error: any) {
    logger.error('Error in getTopComment', error);
    return null;
  }
}

