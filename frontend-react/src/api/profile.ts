/**
 * Profile API using Supabase REST API
 * Supports realm_profiles (per-realm) with fallback to profiles when realmId omitted or no row.
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { stripBlobUrlForApi } from '@/lib/r2-url-helper';
import type { UserProfile } from '@/types/profile';
import type { Article } from '@/types/article';
import { transformArticle } from './articles';

/** Read one row from realm_profiles; returns null if not found. */
async function getRealmProfileRow(
  userId: string,
  realmId: string
): Promise<{
  user_id: string;
  realm_id: string;
  username: string | null;
  nickname: string | null;
  tag: string | null;
  bio: string | null;
  avatar: string | null;
  cover_image: string | null;
  created_at: string;
  updated_at: string;
} | null> {
  const { data, error } = await supabase
    .from('realm_profiles')
    .select('user_id, realm_id, username, nickname, tag, bio, avatar, cover_image, created_at, updated_at')
    .eq('user_id', userId)
    .eq('realm_id', realmId)
    .maybeSingle();

  if (error) {
    logger.warn('[getRealmProfileRow] Error:', error);
    return null;
  }
  return data;
}

/** Map profiles row or realm_profiles row to minimal shape (id = user id for links). */
function toMinimalShape(row: { id?: string; user_id?: string; username?: string | null; nickname?: string | null; tag?: string | null; avatar?: string | null }): {
  id: string;
  username: string;
  nickname: string;
  tag?: string;
  avatar?: string;
} {
  const id = (row as any).id ?? (row as any).user_id ?? '';
  return {
    id,
    username: row.username ?? '',
    nickname: row.nickname ?? row.username ?? '',
    tag: row.tag ?? undefined,
    avatar: row.avatar ?? undefined,
  };
}

/**
 * Получить минимальную информацию о профиле пользователя по UID (для карточек статей).
 * When realmId is provided, reads from realm_profiles; fallback to profiles if no row.
 */
export async function getUserProfileMinimal(
  userId: string | number,
  realmId?: string | null
): Promise<{
  id: string;
  username: string;
  nickname: string;
  tag?: string;
  avatar?: string;
} | null> {
  try {
    const userIdStr = typeof userId === 'number' ? userId.toString() : userId;

    if (realmId) {
      const row = await getRealmProfileRow(userIdStr, realmId);
      if (row) return toMinimalShape(row);
      const { data } = await supabase
        .from('profiles')
        .select('id, username, nickname, tag, avatar')
        .eq('id', userIdStr)
        .maybeSingle();
      return data ? toMinimalShape(data) : null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, nickname, tag, avatar')
      .eq('id', userIdStr)
      .maybeSingle();

    if (error) {
      logger.warn('[getUserProfileMinimal] Error fetching profile:', error);
      return null;
    }
    return data ? toMinimalShape(data) : null;
  } catch (error) {
    logger.warn('[getUserProfileMinimal] Unexpected error:', error);
    return null;
  }
}

/**
 * Получить профиль пользователя.
 * When realmId is provided: reads from realm_profiles, fallback to profiles if no row; filters articles/comments/bookmarks by realm.
 * When realmId is omitted: current behavior (profiles only).
 */
export async function getUserProfile(userId: string, realmId?: string | null): Promise<UserProfile> {
  try {
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    const currentUserId = currentUser ? currentUser.id : undefined;
    const profileUuid = userId;

    logger.debug('[getUserProfile] Starting profile fetch:', {
      requestedUserId: userId,
      profileUuid,
      currentUserId,
      realmId: realmId ?? undefined,
    });

    let profile: any = null;
    let role: string | undefined;
    let followersCountFromProfile: number | null = null;

    if (realmId) {
      const realmRow = await getRealmProfileRow(profileUuid, realmId);
      if (realmRow) {
        profile = {
          id: realmRow.user_id,
          username: realmRow.username ?? '',
          nickname: realmRow.nickname ?? realmRow.username ?? '',
          tag: realmRow.tag,
          bio: realmRow.bio,
          avatar: realmRow.avatar,
          cover_image: realmRow.cover_image,
          created_at: realmRow.created_at,
          avatar_url: realmRow.avatar,
          cover_url: realmRow.cover_image,
        };
        const { data: profileRow } = await supabase
          .from('profiles')
          .select('role, followers_count')
          .eq('id', profileUuid)
          .maybeSingle();
        role = (profileRow as any)?.role;
        followersCountFromProfile = (profileRow as any)?.followers_count ?? null;
      }
      if (!profile) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url')
          .eq('id', profileUuid)
          .maybeSingle();
        if (profileError) throw new Error(`Database error: ${profileError.message}`);
        if (!profileData) throw new Error('User not found');
        profile = profileData;
        role = (profile as any).role;
        followersCountFromProfile = (profile as any).followers_count ?? null;
      }
    } else {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url')
        .eq('id', profileUuid)
        .maybeSingle();
      profile = profileData;
      if (profileError) {
        logger.error('Database error fetching user profile:', profileError);
        throw new Error(`Database error: ${profileError.message}`);
      }
      if (!profile) {
        logger.warn('Profile not found for UUID:', profileUuid);
        logger.info('Attempting to create missing profile for UUID:', profileUuid);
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
        if (createError) throw new Error('User not found');
        if (!createdProfile) throw new Error('User not found');
        const { data: newProfile } = await supabase
          .from('profiles')
          .select('id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url')
          .eq('id', profileUuid)
          .maybeSingle();
        if (!newProfile) throw new Error('User not found');
        profile = newProfile;
      }
      role = (profile as any).role;
      followersCountFromProfile = (profile as any).followers_count ?? null;
    }

    if (!profile.username && !realmId) {
      const { data: usernameRow } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', profileUuid)
        .maybeSingle();
      if (usernameRow?.username) (profile as any).username = usernameRow.username;
    }

    let articlesQuery = supabase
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
      .not('published_at', 'is', null);
    if (realmId) {
      articlesQuery = articlesQuery.eq('realm_id', realmId);
    }
    articlesQuery = articlesQuery.order('created_at', { ascending: false });

    const [
      articlesRes,
      commentsRes,
      bookmarksRes,
      followingRes,
      followersRes,
    ] = await Promise.all([
      articlesQuery,
      supabase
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
        .limit(50),
      supabase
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
        .limit(50),
      supabase
        .from('follows')
        .select(`
          id,
          following:profiles!follows_following_id_fkey (
            id,
            username,
            avatar
          )
        `)
        .eq('follower_id', profileUuid),
      supabase
        .from('follows')
        .select('id', { count: 'exact', head: true })
        .eq('following_id', profileUuid),
    ]);

    const articles = articlesRes.data;
    const articlesError = articlesRes.error;
    if (articlesError) logger.error('Error fetching user articles', articlesError);

    let comments = commentsRes.data;
    const commentsError = commentsRes.error;
    if (commentsError) logger.error('Error fetching user comments', commentsError);
    if (realmId && Array.isArray(comments)) {
      comments = comments.filter((c: any) => c?.article?.realm_id === realmId);
    }

    let bookmarks = bookmarksRes.data;
    if (realmId && Array.isArray(bookmarks)) {
      bookmarks = bookmarks.filter((b: any) => b?.article?.realm_id === realmId);
    }
    const bookmarksError = bookmarksRes.error;
    if (bookmarksError) logger.error('Error fetching user bookmarks', bookmarksError);

    const followingData = followingRes.data;
    const followingError = followingRes.error;
    if (followingError) logger.error('Error fetching following', followingError);

    const followersCount = followersRes.count;
    const followersError = followersRes.error;
    if (followersError) logger.error('Error fetching followers count', followersError);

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
        id: (profile.id ?? profile.user_id) ? uuidToNumber(profile.id ?? profile.user_id) : 0,
        uuid: profile.id ?? profile.user_id,
        username: profile.username || '',
        role: role ?? (profile as any).role ?? undefined,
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
          typeof followersCountFromProfile === 'number'
            ? followersCountFromProfile
            : typeof profile.followers_count === 'number'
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
 * Обновить профиль пользователя.
 * When realmId is provided: upsert realm_profiles (tag uniqueness per realm).
 * When realmId is omitted: update profiles (legacy).
 */
export async function updateProfile(
  input: {
    username?: string;
    bio?: string;
    avatar?: string;
    coverImage?: string;
    tag?: string;
  },
  userIdOverride?: string,
  realmId?: string | null
): Promise<UserProfile> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const effectiveUserId = userIdOverride || user?.id;
    if (!effectiveUserId) throw new Error('Not authenticated');

    if (realmId) {
      const existing = await getRealmProfileRow(effectiveUserId, realmId);
      const base = existing ?? {
        user_id: effectiveUserId,
        realm_id: realmId,
        username: null,
        nickname: null,
        tag: null,
        bio: null,
        avatar: null,
        cover_image: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const row: Record<string, unknown> = {
        user_id: effectiveUserId,
        realm_id: realmId,
        username: input.username !== undefined ? input.username : (base.username ?? null),
        nickname: input.username !== undefined ? input.username : (base.nickname ?? base.username ?? null),
        tag: base.tag ?? null,
        bio: input.bio !== undefined ? input.bio : (base.bio ?? null),
        avatar: input.avatar !== undefined ? input.avatar : (base.avatar ?? null),
        cover_image: input.coverImage !== undefined ? stripBlobUrlForApi(input.coverImage) ?? null : (base.cover_image ?? null),
        created_at: base.created_at,
        updated_at: new Date().toISOString(),
      };
      if (input.tag !== undefined) {
        const trimmedTag = input.tag.trim();
        if (!/^[a-zA-Z0-9_]{3,24}$/.test(trimmedTag)) {
          throw new Error('Tag must be 3-24 chars: letters, numbers, underscore');
        }
        const { data: existingTag, error: tagError } = await supabase
          .from('realm_profiles')
          .select('user_id')
          .eq('realm_id', realmId)
          .eq('tag', trimmedTag)
          .neq('user_id', effectiveUserId)
          .maybeSingle();
        if (tagError) {
          logger.error('Error checking tag uniqueness (realm)', tagError);
          throw tagError;
        }
        if (existingTag) throw new Error('Tag is already taken');
        row.tag = trimmedTag;
      }

      const { error } = await supabase.from('realm_profiles').upsert(row as any, {
        onConflict: 'user_id,realm_id',
      });
      if (error) {
        logger.error('Error updating realm_profiles', error);
        throw error;
      }
      return await getUserProfile(effectiveUserId, realmId);
    }

    const updateData: any = {};
    if (input.username !== undefined) updateData.username = input.username;
    if (input.bio !== undefined) updateData.bio = input.bio;
    if (input.avatar !== undefined) {
      updateData.avatar = input.avatar;
      updateData.avatar_url = input.avatar;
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
      if (existingTag) throw new Error('Tag is already taken');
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
    return await getUserProfile(effectiveUserId);
  } catch (error: any) {
    logger.error('Error in updateProfile', error);
    throw error;
  }
}

/**
 * Обновить профиль пользователя (возвращает User для обратной совместимости).
 * When realmId is provided, upserts realm_profiles for that realm.
 */
export async function updateUserProfile(
  input: {
    username?: string;
    bio?: string;
    avatar?: string;
    coverImage?: string;
    tag?: string;
  },
  realmId?: string | null
): Promise<{ nickname: string; bio?: string; avatar?: string; coverImage?: string; tag?: string }> {
  const profile = await updateProfile(input, undefined, realmId);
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

