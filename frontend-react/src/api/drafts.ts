/**
 * Drafts API using Supabase REST API
 * Работает с отдельной таблицей drafts
 */
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import { stripBlobUrlForApi, sanitizeBlockNoteContent } from '@/lib/r2-url-helper'
import { getPlainTextFromBlocks } from '@/pages/create-edit/utils'
import { CONTENT_MAX_LENGTH } from '@/pages/create-edit/constants'
import type { Article } from '@/types/article'

/**
 * Преобразование черновика из базы данных в формат Article
 * Структура таблицы drafts:
 * - id: uuid
 * - author_id: uuid
 * - title: text
 * - content: text
 * - summary: text (соответствует excerpt)
 * - cover_url: text (соответствует preview_image)
 * - tags: _text (массив текста)
 * - difficulty: text (easy/medium/hard)
 * - created_at: timestamptz
 * - updated_at: timestamptz
 */
/**
 * Преобразование difficulty из backend (easy/medium/hard) в frontend (beginner/intermediate/advanced)
 */
function mapDifficultyToFrontend(diff: string | null | undefined): 'beginner' | 'intermediate' | 'advanced' {
  const map: Record<string, 'beginner' | 'intermediate' | 'advanced'> = {
    easy: 'beginner',
    medium: 'intermediate',
    hard: 'advanced',
  }
  return map[diff ?? ''] || 'intermediate'
}

function transformDraft(draft: any, _userId?: string): Article {
  // Преобразуем content из text в строку (HTML) и JSON
  const rawContent = draft.content ?? '';
  let content: string = '';
  let contentJSON: any = null;

  if (typeof rawContent === 'string') {
    try {
      const parsed = JSON.parse(rawContent);
      contentJSON = parsed;
      content = rawContent; // сохраняем оригинал для HTML fallback
    } catch {
      content = rawContent; // обычный HTML или текст
      contentJSON = null;
    }
  } else if (Array.isArray(rawContent)) {
    contentJSON = { document: rawContent };
    content = JSON.stringify(rawContent);
  } else if (rawContent && typeof rawContent === 'object') {
    contentJSON = rawContent;
    content = JSON.stringify(rawContent);
  } else {
    content = '';
    contentJSON = null;
  }

  return {
    id: String(draft.id),
    title: draft.title || '',
    content: content, // content должен быть string
    contentJSON: contentJSON, // JSON структура для редактора
    excerpt: draft.summary || '', // summary -> excerpt
    tags: draft.tags || [],
    difficulty: mapDifficultyToFrontend(draft.difficulty),
    previewImage: draft.cover_url || undefined, // cover_url -> preview_image, null -> undefined
    author: draft.author || {
      id: draft.author_id,
      username: draft.author?.username || '',
      avatar: draft.author?.avatar_url || undefined,
    },
    likes: 0, // Черновики не имеют лайков
    dislikes: 0,
    views: 0, // Черновики не имеют просмотров
    createdAt: draft.created_at ? new Date(draft.created_at).toISOString() : new Date().toISOString(),
    updatedAt: draft.updated_at ? new Date(draft.updated_at).toISOString() : (draft.created_at ? new Date(draft.created_at).toISOString() : new Date().toISOString()),
    publishedAt: undefined, // Черновики не опубликованы (undefined вместо null)
    status: 'draft',
    isBookmarked: false,
  };
}

/**
 * Получить все черновики пользователя
 */
export async function getDrafts(skip: number = 0, take: number = 100): Promise<Article[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('drafts')
      .select(`
        *,
        author:profiles (
          id,
          username,
          avatar_url
        )
      `)
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false })
      .range(skip, skip + take - 1);

    if (error) {
      logger.error('Error fetching drafts', error);
      throw error;
    }

    return (data || []).map((draft: any) => transformDraft(draft, user.id));
  } catch (error: any) {
    logger.error('Error in getDrafts', error);
    throw error;
  }
}

/**
 * Получить черновик по ID
 */
export async function getDraft(id: string): Promise<Article> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('drafts')
      .select(`
        *,
        author:profiles (
          id,
          username,
          avatar_url
        )
      `)
      .eq('id', id)
      .eq('author_id', user.id)
      .single();

    if (error) {
      logger.error('Error fetching draft', error);
      throw error;
    }

    if (!data) {
      throw new Error('Draft not found');
    }

    return transformDraft(data, user.id);
  } catch (error: any) {
    logger.error('Error in getDraft', error);
    throw error;
  }
}

/**
 * Создать черновик
 */
export async function createDraft(data: {
  title: string;
  content: any;
  excerpt: string;
  tags: string[];
  difficulty: string;
  previewImage?: string | null;
}): Promise<Article> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const contentBlocks = data.content?.blocks ?? (Array.isArray(data.content) ? data.content : []);
    if (getPlainTextFromBlocks(contentBlocks).length > CONTENT_MAX_LENGTH) {
      throw new Error(`Content must not exceed ${CONTENT_MAX_LENGTH.toLocaleString()} characters`);
    }

    // Преобразуем content в JSON строку, если это массив
    const contentString = Array.isArray(data.content) 
      ? JSON.stringify(data.content) 
      : (typeof data.content === 'string' ? data.content : JSON.stringify(data.content || []));

    const { data: draft, error } = await supabase
      .from('drafts')
      .insert({
        title: data.title,
        content: sanitizeBlockNoteContent(contentString), // content как text (JSON строка), blob URLs удалены
        summary: data.excerpt, // excerpt -> summary
        tags: data.tags,
        difficulty: data.difficulty || 'medium',
        cover_url: stripBlobUrlForApi(data.previewImage) ?? null, // never persist blob URLs
        author_id: user.id,
      })
      .select(`
        *,
        author:profiles (
          id,
          username,
          avatar_url
        )
      `)
      .single();

    if (error) {
      logger.error('Error creating draft', error);
      throw error;
    }

    return transformDraft(draft, user.id);
  } catch (error: any) {
    logger.error('Error in createDraft', error);
    throw error;
  }
}

/**
 * Обновить черновик
 */
export async function updateDraft(
  id: string,
  data: {
    title?: string;
    content?: any;
    excerpt?: string;
    tags?: string[];
    difficulty?: string;
    previewImage?: string | null;
  }
): Promise<Article> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    if (data.content !== undefined) {
      const contentBlocks = data.content?.blocks ?? (Array.isArray(data.content) ? data.content : []);
      if (getPlainTextFromBlocks(contentBlocks).length > CONTENT_MAX_LENGTH) {
        throw new Error(`Content must not exceed ${CONTENT_MAX_LENGTH.toLocaleString()} characters`);
      }
    }

    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.content !== undefined) {
      // Преобразуем content в JSON строку, если это массив
      updateData.content = sanitizeBlockNoteContent(Array.isArray(data.content)
        ? JSON.stringify(data.content)
        : (typeof data.content === 'string' ? data.content : JSON.stringify(data.content || [])));
    }
    if (data.excerpt !== undefined) updateData.summary = data.excerpt; // excerpt -> summary
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.difficulty !== undefined) updateData.difficulty = data.difficulty;
    if (data.previewImage !== undefined) updateData.cover_url = stripBlobUrlForApi(data.previewImage) ?? null;

    // RLS гарантирует, что пользователь может обновлять только свои черновики
    const { data: draft, error } = await supabase
      .from('drafts')
      .update(updateData)
      .eq('id', id)
      .eq('author_id', user.id) // явная проверка владельца
      .select(`
        *,
        author:profiles (
          id,
          username,
          avatar_url
        )
      `)
      .single();

    if (error) {
      logger.error('Error updating draft', error);
      throw error;
    }

    if (!draft) {
      throw new Error('Draft not found');
    }

    return transformDraft(draft, user.id);
  } catch (error: any) {
    logger.error('Error in updateDraft', error);
    throw error;
  }
}

/**
 * Удалить черновик
 */
export async function deleteDraft(id: string): Promise<boolean> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // RLS гарантирует, что пользователь может удалять только свои черновики
    // Если черновик уже не существует — тихий успех (idempotent)
    const { error } = await supabase
      .from('drafts')
      .delete()
      .eq('id', id)
      .eq('author_id', user.id); // явная проверка владельца

    if (error) {
      logger.error('Error deleting draft', error);
      throw error;
    }

    return true;
  } catch (error: any) {
    logger.error('Error in deleteDraft', error);
    throw error;
  }
}

