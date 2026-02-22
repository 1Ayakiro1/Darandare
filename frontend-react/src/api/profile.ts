/**
 * Profile API using Supabase REST API
 * Supabase API
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { stripBlobUrlForApi } from '@/lib/r2-url-helper';
import type { UserProfile } from '@/types/profile';
import type { Article } from '@/types/article';
import { transformArticle } from './articles';

/**
 * Получить минимальную информацию о профиле пользователя по UID (для карточек статей)
 */
export async function getUserProfileMinimal(userId: string | number): Promise<{
  id: string;
  username: string;
  nickname: string;
  tag?: string;
  avatar?: string;
} | null> {
  try {
    // Конвертируем userId в string для запроса
    const userIdStr = typeof userId === 'number' ? userId.toString() : userId;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, nickname, tag, avatar')
      .eq('id', userIdStr)
      .maybeSingle();

    if (error) {
      logger.warn('[getUserProfileMinimal] Error fetching profile:', error);
      return null;
    }

    return data;
  } catch (error) {
    logger.warn('[getUserProfileMinimal] Unexpected error:', error);
    return null;
  }
}

/**
 * Получить профиль пользователя
 */
export async function getUserProfile(userId: string): Promise<UserProfile> {
  try {
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    const currentUserId = currentUser ? currentUser.id : undefined;

    const profileUuid = userId;

    logger.debug('[getUserProfile] Starting profile fetch:', {
      requestedUserId: userId,
      profileUuid,
      currentUserId
    });

    let profile = null;
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url')
      .eq('id', profileUuid)
      .maybeSingle();
    profile = profileData;

    logger.debug('[getUserProfile] Profile query result:', {
      profileUuid,
      profileFound: !!profile,
      profileError,
      profileData: profile ? {
        id: profile.id,
        username: profile.username,
        hasRole: !!profile.role
      } : null
    });

    if (profileError) {
      logger.error('Database error fetching user profile:', profileError);
      throw new Error(`Database error: ${profileError.message}`);
    }

    if (!profile) {
      logger.warn('Profile not found for UUID:', profileUuid);

      // Попробуем найти профиль без учета RLS политик
      const { data: allProfiles, error: allProfilesError } = await supabase
        .from('profiles')
        .select('id, username')
        .limit(5);

      logger.debug('[getUserProfile] Sample profiles in database:', {
        error: allProfilesError,
        profiles: allProfiles?.map((p: any) => ({ id: p.id, username: p.username })) || []
      });

      // Попробуем создать профиль автоматически, если он не существует
      logger.info('Attempting to create missing profile for UUID:', profileUuid);
      try {
        const usernameFromUuid = `user_${profileUuid.slice(0, 8)}`;
        const { data: createdProfile, error: createError } = await supabase
          .from('profiles')
          .upsert(
            {
              id: profileUuid,
              username: usernameFromUuid,
              nickname: usernameFromUuid,
              role: 'user',
              created_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          )
          .select()
          .maybeSingle();

        if (createError) {
          logger.error('Failed to create profile:', createError);
      throw new Error('User not found');
        }

        if (createdProfile) {
          logger.info('Successfully created profile for UUID:', profileUuid);
          // Повторяем запрос профиля
          const { data: newProfile } = await supabase
            .from('profiles')
            .select('id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url')
            .eq('id', profileUuid)
            .maybeSingle();

          if (newProfile) {
            profile = newProfile;
          } else {
            throw new Error('User not found');
          }
        } else {
          throw new Error('User not found');
        }
      } catch (createError) {
        logger.error('Error creating profile:', createError);
        throw new Error('User not found');
      }
    }

    // Всегда явно подтягиваем role, чтобы не потерять колонку из-за кеша/различий типов
    const { data: roleRow } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', profileUuid)
      .maybeSingle()
    if (roleRow?.role) {
      (profile as any).role = roleRow.role
    }

    // Если username пуст, поднимаем его отдельным запросом по id
    if (!profile.username) {
      const { data: usernameRow } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', profileUuid)
        .maybeSingle();
      if (usernameRow?.username) {
        (profile as any).username = usernameRow.username;
      }
    }

    // Получаем статьи пользователя (только опубликованные, не черновики)
    const { data: articles, error: articlesError } = await supabase
      .from('articles')
      .select(`
        *,
        author:profiles!articles_author_id_fkey (
          id,
          username,
          avatar
        ),
        comments:comments!comments_article_id_fkey (
          id
        )
      `)
      .eq('author_id', profileUuid)
      .not('published_at', 'is', null) // Исключаем черновики
      .order('created_at', { ascending: false });

    if (articlesError) {
      logger.error('Error fetching user articles', articlesError);
    }

    // Получаем комментарии пользователя (только к опубликованным статьям, не черновикам)
    const { data: comments, error: commentsError } = await supabase
      .from('comments')
      .select(`
        id,
        text,
        created_at,
        article:articles!comments_article_id_fkey (
          id,
          title,
          author_id,
          published_at
        )
      `)
      .eq('author_id', profileUuid)
      .order('created_at', { ascending: false })
      .limit(50);

    if (commentsError) {
      logger.error('Error fetching user comments', commentsError);
    }

    // Получаем закладки пользователя (только для опубликованных, не удаленных статей)
    const { data: bookmarks, error: bookmarksError } = await supabase
      .from('bookmarks')
      .select(`
        id,
        created_at,
        article:articles!bookmarks_article_id_fkey (
          id,
          title,
          excerpt,
          preview_image,
          author_id,
          published_at
        )
      `)
      .eq('user_id', profileUuid)
      .order('created_at', { ascending: false })
      .limit(50);

    if (bookmarksError) {
      logger.error('Error fetching user bookmarks', bookmarksError);
    }

    // Получаем подписки
    const { data: followingData, error: followingError } = await supabase
      .from('follows')
      .select(`
        id,
        following:profiles!follows_following_id_fkey (
          id,
          username,
          avatar
        )
      `)
      .eq('follower_id', profileUuid);

    if (followingError) {
      logger.error('Error fetching following', followingError);
    }

    // Получаем количество подписчиков (followers)
    const { count: followersCount, error: followersError } = await supabase
      .from('follows')
      .select('id', { count: 'exact', head: true })
      .eq('following_id', profileUuid)

    if (followersError) {
      logger.error('Error fetching followers count', followersError)
    }

    const isSoftDeleted = (item: any) => {
      const deletedAt = item?.deleted_at || item?.deletedAt
      return Boolean(deletedAt)
    }

    const isValidArticle = (item: any) => item && item.id

    // Фильтруем удаленные статьи (soft delete / статус deleted) и черновики
    const filteredArticlesRaw = (articles || []).filter((a: any) => {
      if (isSoftDeleted(a)) return false
      // Исключаем черновики (статьи без published_at)
      if (!a.published_at) return false
      return true
    })

    // Видимые статьи (только опубликованные, не удалённые)
    const visibleArticles = filteredArticlesRaw;
    const totalLikes = visibleArticles.reduce((sum: number, article: any) => sum + (article.likes_count || 0), 0);

    // Получаем все уникальные теги
    const allTags = visibleArticles.flatMap((a: any) => a.tags || []);
    const tagCounts = allTags.reduce((acc: Record<string, number>, tag: string) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {});

    const topTags = Object.entries(tagCounts)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 10)
      .map(([tag]) => tag);

    const transformedArticles: Article[] = visibleArticles.map((article: any) => 
      transformArticle(article, currentUserId ? String(currentUserId) : undefined)
    );

    const uuidToNumber = (uuid: string): number => {
      let hash = 0;
      for (let i = 0; i < uuid.length; i++) {
        const char = uuid.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      return Math.abs(hash);
    };

    const normalizeStr = (value: any) => (typeof value === 'string' && value.trim().length > 0 ? value.trim() : null)

    const normalizedTag = typeof profile.tag === 'string' ? profile.tag : null

    const normalizedAvatar =
      normalizeStr(profile.avatar) ||
      normalizeStr(profile.avatar_url) ||
      normalizeStr((profile as any).avatarUrl) ||
      normalizeStr((profile as any).avatar_url) ||
      normalizeStr((profile as any).avatar) ||
      normalizeStr((profile as any).photo_url) ||
      null

    const normalizedCover =
      normalizeStr(profile.cover_image) ||
      normalizeStr(profile.cover_url) ||
      normalizeStr((profile as any).coverImageUrl) ||
      normalizeStr((profile as any).coverImage) ||
      normalizeStr((profile as any).cover_image) ||
      normalizeStr((profile as any).coverUrl) ||
      normalizeStr((profile as any).cover) ||
      normalizeStr((profile as any).banner_url) ||
      null

    const userProfile: UserProfile = {
      user: {
        id: profile.id ? uuidToNumber(profile.id) : 0,
        uuid: profile.id,
        username: profile.username || '',
        role: (profile as any).role || undefined,
        tag: normalizedTag ?? undefined,
        bio: profile.bio || null,
        memberSince: profile.created_at || new Date().toISOString(),
        avatarUrl: normalizedAvatar ?? undefined,
        coverImageUrl: normalizedCover ?? undefined,
      },
      stats: {
        publishedArticles: visibleArticles.length,
        totalLikes,
        totalComments: (comments || []).filter((c: any) => {
          // Исключаем удаленные комментарии (если поле deleted_at существует и не null)
          if (c?.deleted_at) return false
          // Исключаем комментарии к удаленным статьям (если поле deleted_at существует и не null)
          if (!isValidArticle(c.article)) return false
          if (c.article?.deleted_at) return false
          // Исключаем комментарии к черновикам (статьи без published_at)
          if (!c.article?.published_at) return false
          return true
        }).length,
        followers:
          typeof profile.followers_count === 'number'
            ? profile.followers_count
            : typeof followersCount === 'number'
              ? followersCount
              : 0,
        following: (followingData || []).length,
      },
      highlights: {
        tags: topTags,
        recentArticleCount: visibleArticles.length,
      },
      articles: transformedArticles,
      comments: (comments || [])
        .filter((c: any) => {
          // Исключаем удаленные комментарии (если поле deleted_at существует и не null)
          if (c?.deleted_at) return false
          // Исключаем комментарии к удаленным статьям (если поле deleted_at существует и не null)
          if (!isValidArticle(c.article)) return false
          if (c.article?.deleted_at) return false
          // Исключаем комментарии к черновикам (статьи без published_at)
          if (!c.article?.published_at) return false
          return true
        })
        .map((c: any) => ({
        id: String(c.id),
        text: c.text,
        createdAt: c.created_at,
        article: {
          id: String(c.article?.id || ''),
          title: c.article?.title || '',
        },
      })),
      bookmarks: (bookmarks || [])
        .filter((b: any) => {
          // Исключаем закладки к удаленным статьям (если поле deleted_at существует и не null)
          if (!isValidArticle(b.article)) return false
          if (b.article?.deleted_at) return false
          // Исключаем закладки к черновикам (статьи без published_at)
          if (!b.article?.published_at) return false
          return true
        })
        .map((b: any) => ({
        id: String(b.id),
        createdAt: b.created_at,
        article: {
          id: String(b.article?.id || ''),
          title: b.article?.title || '',
          excerpt: b.article?.excerpt || null,
          previewImage: b.article?.preview_image || null,
        },
      })),
    };

    return userProfile;
  } catch (error: any) {
    logger.error('Error in getUserProfile', error);
    throw error;
  }
}

/**
 * Обновить профиль пользователя
 * Возвращает обновленный UserProfile
 */
export async function updateProfile(
  input: {
  username?: string;
  bio?: string;
  avatar?: string;
  coverImage?: string;
  tag?: string;
  },
  userIdOverride?: string
): Promise<UserProfile> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    const effectiveUserId = userIdOverride || user?.id;
    if (!effectiveUserId) {
      throw new Error('Not authenticated');
    }

    const updateData: any = {};
    if (input.username !== undefined) updateData.username = input.username;
    if (input.bio !== undefined) updateData.bio = input.bio;
    if (input.avatar !== undefined) {
      updateData.avatar = input.avatar;
      updateData.avatar_url = input.avatar; // дублируем в snake_case колонку
    }
    if (input.coverImage !== undefined) {
      const safe = stripBlobUrlForApi(input.coverImage) ?? null;
      updateData.cover_image = safe;
      updateData.cover_url = safe;
    }
    if (input.tag !== undefined) {
      const trimmedTag = input.tag.trim();
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(trimmedTag)) {
        throw new Error('Tag must be 3-24 chars: letters, numbers, underscore');
      }
      // Проверка уникальности
      const { data: existingTag, error: tagError } = await supabase
        .from('profiles')
        .select('id')
        .eq('tag', trimmedTag)
        .neq('id', effectiveUserId)
        .maybeSingle();

      if (tagError) {
        logger.error('Error checking tag uniqueness', tagError);
        throw tagError;
      }
      if (existingTag) {
        throw new Error('Tag is already taken');
      }

      updateData.tag = trimmedTag;
    }

    const { error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', effectiveUserId);

    if (error) {
      logger.error('Error updating profile', error);
      throw error;
    }

    // Получаем обновленный профиль
    return await getUserProfile(effectiveUserId);
  } catch (error: any) {
    logger.error('Error in updateProfile', error);
    throw error;
  }
}

/**
 * Обновить профиль пользователя (возвращает User для обратной совместимости)
 */
export async function updateUserProfile(input: {
  username?: string;
  bio?: string;
  avatar?: string;
  coverImage?: string;
  tag?: string;
}): Promise<{ nickname: string; bio?: string; avatar?: string; coverImage?: string; tag?: string }> {
  const profile = await updateProfile(input);
  return {
    nickname: profile.user.username,
    bio: profile.user.bio || undefined,
    avatar: profile.user.avatarUrl || undefined,
    coverImage: profile.user.coverImageUrl || undefined,
    tag: profile.user.tag || undefined,
  };
}

/**
 * Поиск пользователей по тегу (для приглашения в коллекции)
 * tag — точное совпадение или начало строки (например "algo" найдёт "algowizard")
 */
export async function searchProfilesByTag(tagQuery: string, limit: number = 20): Promise<Array<{
  id: string;
  username: string;
  nickname?: string;
  tag?: string;
  avatar?: string;
}>> {
  try {
    const q = (tagQuery || '').trim();
    if (q.length < 2) return [];

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, nickname, tag, avatar')
      .not('tag', 'is', null)
      .or(`tag.ilike.%${q}%,username.ilike.%${q}%`)
      .limit(limit);

    if (error) {
      logger.warn('[searchProfilesByTag] Error:', error);
      return [];
    }
    return (data || []).map((p: any) => ({
      id: p.id,
      username: p.username || '',
      nickname: p.nickname,
      tag: p.tag,
      avatar: p.avatar || p.avatar_url,
    }));
  } catch (e) {
    logger.warn('[searchProfilesByTag] Unexpected error:', e);
    return [];
  }
}

