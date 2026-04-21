/**
 * Profile API using Supabase REST API
 * Unified profile: all profile data comes from the `profiles` table.
 * realmId is used only for content filtering (articles, comments, etc.), not for profile data.
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { stripBlobUrlForApi } from '@/lib/r2-url-helper';
import { USERNAME_MAX_LENGTH, PROFILE_TAG_MIN_LENGTH, PROFILE_TAG_MAX_LENGTH } from '@/lib/profile-constants';
import type { UserProfile, ProfileUnifiedComment } from '@/types/profile';
import type { Article } from '@/types/article';


/** Map profiles row to minimal shape (id = user id for links). */
function toMinimalShape(row: { id?: string; user_id?: string; username?: string | null; tag?: string | null; avatar_url?: string | null }): {
  id: string;
  username: string;
  tag: string | null;
  avatar?: string | null;
} {
  return {
    id: row.id ?? row.user_id ?? '',
    username: row.username ?? '',
    tag: row.tag ?? null,
    avatar: row.avatar_url ?? null,
  };
}

/**
 * Count-only stats for profile tab badges: unified comments (article + post + discussion).
 * Always global (no realm filtering) — unified profile shows totals across all realms.
 */
async function getProfileStatsCounts(
  userId: string,
): Promise<{ unifiedCommentsCount: number; bookmarksCount: number }> {
  const [commentsRes, postCommentsRes, discussionRepliesRes] = await Promise.all([
    supabase.from('comments').select('id', { count: 'exact', head: true }).eq('author_id', userId),
    supabase.from('post_comments').select('id', { count: 'exact', head: true }).eq('author_id', userId),
    supabase.from('discussion_replies').select('id', { count: 'exact', head: true }).eq('author_id', userId),
  ]);
  const unifiedCommentsCount =
    (commentsRes.count ?? 0) + (postCommentsRes.count ?? 0) + (discussionRepliesRes.count ?? 0);
  return { unifiedCommentsCount, bookmarksCount: 0 };
}

/**
 * Получить минимальную информацию о профиле пользователя по UID (для карточек статей).
 */
export async function getUserProfileMinimal(
  userId: string | number,
): Promise<{
  id: string;
  username: string;
  tag: string | null;
  avatar?: string | null;
} | null> {
  try {
    const userIdStr = typeof userId === 'number' ? userId.toString() : userId;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, tag, avatar_url')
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

export interface GetUserProfileOptions {
  /** When false, skip fetching articles/comments/bookmarks; return empty arrays and stats from count queries only. Default true. */
  lists?: boolean;
}

/**
 * Получить профиль пользователя (единый, из profiles таблицы).
 * realmId used only for content filtering (articles, comments), not for profile data.
 * When options.lists is false: only fetches profile row, follows, and counts (no article/comment/bookmark lists).
 */
export async function getUserProfile(
  userId: string,
  realmId?: string | null,
  options?: { lists?: boolean }
): Promise<UserProfile> {
  console.log('[getUserProfile] Called with:', { userId, realmId, options });
  try {
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    const currentUserId = currentUser ? currentUser.id : undefined;
    const profileUuid = userId;

    logger.debug('[getUserProfile] Starting profile fetch:', {
      requestedUserId: userId,
      profileUuid,
      currentUserId,
    });

    let profile: any = null;
    let role: string | undefined;
    let followersCountFromProfile: number | null = null;

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select(
        'id, username, role, bio, tag, avatar_url, cover_url, created_at, followers_count, promo_enabled, promo_title, promo_description, promo_link_url, promo_banner_url'
      )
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
            tag: `user_${profileUuid.slice(0, 8)}`,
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
        .select(
          'id, username, role, bio, tag, avatar_url, cover_url, created_at, followers_count, promo_enabled, promo_title, promo_description, promo_link_url, promo_banner_url'
        )
        .eq('id', profileUuid)
        .maybeSingle();
      if (!newProfile) throw new Error('User not found');
      profile = newProfile;
    }
    role = (profile as any).role;
    followersCountFromProfile = (profile as any).followers_count ?? null;

    if (!profile.username) {
      const { data: usernameRow } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', profileUuid)
        .maybeSingle();
      if (usernameRow?.username) (profile as any).username = usernameRow.username;
    }

    const skipLists = options?.lists === false;

    if (skipLists) {
      // Используем новую оптимизированную функцию для статистики (только опубликованные)
      const { getUserArticlesStats } = await import('./user-articles');
      const articlesStatsPromise = getUserArticlesStats(profileUuid, realmId, false);
      
      const [articlesStats, followingRes, followersRes] = await Promise.all([
        articlesStatsPromise,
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

      const publishedArticlesCount = articlesStats.published_articles;
      console.log('[Profile API skipLists] publishedArticlesCount:', publishedArticlesCount, 'from stats:', articlesStats);
      const followingData = followingRes.data;
      const followersCount = followersRes.count;

      let postsCount = 0;
      let discussionsCount = 0;
      const postsCountQuery = supabase.from('posts').select('id', { count: 'exact', head: true }).eq('author_id', profileUuid);
      const discussionsCountQuery = supabase.from('discussions').select('id', { count: 'exact', head: true }).eq('author_id', profileUuid);
      if (realmId) {
        const [pRes, dRes] = await Promise.all([
          postsCountQuery.eq('realm_id', realmId),
          discussionsCountQuery.eq('realm_id', realmId),
        ]);
        postsCount = pRes.count ?? 0;
        discussionsCount = dRes.count ?? 0;
      } else {
        const [pRes, dRes] = await Promise.all([postsCountQuery, discussionsCountQuery]);
        postsCount = pRes.count ?? 0;
        discussionsCount = dRes.count ?? 0;
      }

      const { unifiedCommentsCount, bookmarksCount: bookmarksCountStat } = await getProfileStatsCounts(
        profileUuid,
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
      const normalizeStr = (value: any) => (typeof value === 'string' && value.trim().length > 0 ? value.trim() : null);
      const normalizedTag = typeof profile.tag === 'string' ? profile.tag : null;
      const normalizedAvatar =
        normalizeStr(profile.avatar_url) ||
        normalizeStr((profile as any).avatarUrl) ||
        normalizeStr((profile as any).avatar_url) ||
        normalizeStr((profile as any).photo_url) ||
        null;
      const normalizedCover =
        normalizeStr(profile.cover_url) ||
        normalizeStr((profile as any).coverImageUrl) ||
        normalizeStr((profile as any).coverImage) ||
        normalizeStr((profile as any).coverUrl) ||
        normalizeStr((profile as any).cover) ||
        normalizeStr((profile as any).banner_url) ||
        null;

      const user = {
        id: (profile.id ?? profile.user_id) ? uuidToNumber(profile.id ?? profile.user_id) : 0,
        uuid: profile.id ?? profile.user_id,
        username: profile.username || '',
        role: role ?? (profile as any).role ?? undefined,
        tag: normalizedTag ?? undefined,
        bio: profile.bio || null,
        memberSince: profile.created_at || new Date().toISOString(),
        avatarUrl: normalizedAvatar ?? undefined,
        coverImageUrl: normalizedCover ?? undefined,
      };
      const stats = {
        publishedArticles: publishedArticlesCount,
        totalLikes: 0,
        totalComments: unifiedCommentsCount,
        followers:
          typeof followersCountFromProfile === 'number'
            ? followersCountFromProfile
            : typeof profile.followers_count === 'number'
              ? profile.followers_count
              : typeof followersCount === 'number'
                ? followersCount
                : 0,
        following: (followingData || []).length,
        postsCount,
        discussionsCount,
        bookmarksCount: bookmarksCountStat ?? 0,
      };
      const highlights = {
        tags: [] as string[],
        recentArticleCount: publishedArticlesCount,
      };
      return {
        user,
        stats,
        highlights,
        articles: [],
        comments: [],
        bookmarks: [],
      };
    }

    // Используем новый оптимизированный API для статей
    const { getUserArticlesFormatted } = await import('./user-articles');
    const articlesPromise = getUserArticlesFormatted(profileUuid, {
      realmId,
      limit: 50,
      offset: 0,
      includeDrafts: false
    });

    const [
      articles,
      commentsRes,
      bookmarksRes,
      followingRes,
      followersRes,
    ] = await Promise.all([
      articlesPromise,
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

    // articles уже содержит массив Article[] от нового API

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

    let postsCount = 0;
    let discussionsCount = 0;
    const postsCountQuery = supabase.from('posts').select('id', { count: 'exact', head: true }).eq('author_id', profileUuid);
    const discussionsCountQuery = supabase.from('discussions').select('id', { count: 'exact', head: true }).eq('author_id', profileUuid);
    if (realmId) {
      const [pRes, dRes] = await Promise.all([
        postsCountQuery.eq('realm_id', realmId),
        discussionsCountQuery.eq('realm_id', realmId),
      ]);
      postsCount = pRes.count ?? 0;
      discussionsCount = dRes.count ?? 0;
    } else {
      const [pRes, dRes] = await Promise.all([postsCountQuery, discussionsCountQuery]);
      postsCount = pRes.count ?? 0;
      discussionsCount = dRes.count ?? 0;
    }

    const { unifiedCommentsCount, bookmarksCount: bookmarksCountStat } = await getProfileStatsCounts(
      profileUuid,
    );

    // Статьи уже отфильтрованы и трансформированы новым API
    const visibleArticles = articles || [];
    console.log('[Profile API full] visibleArticles.length:', visibleArticles.length, 'articles:', articles);
    const totalLikes = visibleArticles.reduce((sum: number, article: Article) => sum + (article.likes || 0), 0);

    // Получаем все уникальные теги
    const allTags = visibleArticles.flatMap((a: Article) => a.tags || []);
    const tagCounts = allTags.reduce((acc: Record<string, number>, tag: string) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {});

    const topTags = Object.entries(tagCounts)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 10)
      .map(([tag]) => tag);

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
      normalizeStr(profile.avatar_url) ||
      normalizeStr((profile as any).avatarUrl) ||
      normalizeStr((profile as any).avatar_url) ||
      normalizeStr((profile as any).photo_url) ||
      null

    const normalizedCover =
      normalizeStr(profile.cover_url) ||
      normalizeStr((profile as any).coverImageUrl) ||
      normalizeStr((profile as any).coverImage) ||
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
        totalComments: unifiedCommentsCount,
        followers:
          typeof followersCountFromProfile === 'number'
            ? followersCountFromProfile
            : typeof profile.followers_count === 'number'
              ? profile.followers_count
              : typeof followersCount === 'number'
                ? followersCount
                : 0,
        following: (followingData || []).length,
        postsCount,
        discussionsCount,
        bookmarksCount: bookmarksCountStat ?? 0,
      },
      highlights: {
        tags: topTags,
        recentArticleCount: visibleArticles.length,
      },
      articles: visibleArticles,
      comments: (comments || [])
        .filter((c: any) => {
          // Исключаем удаленные комментарии (если поле deleted_at существует и не null)
          if (c?.deleted_at) return false
          // Комментарии к статьям из нового API уже отфильтрованы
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
          // Закладки фильтруются на уровне API
          if (b.article?.deleted_at) return false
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
 * Обновить профиль пользователя (единый, в profiles таблице).
 */
export async function updateProfile(
  input: {
    username?: string;
    bio?: string;
    avatar?: string | null;
    coverImage?: string | null;
    tag?: string | null;
  },
  userIdOverride?: string,
): Promise<UserProfile> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const effectiveUserId = userIdOverride || user?.id;
    if (!effectiveUserId) throw new Error('Not authenticated');

    const trimmedUsername = input.username !== undefined ? input.username.trim() : undefined;
    if (trimmedUsername !== undefined && trimmedUsername.length > USERNAME_MAX_LENGTH) {
      throw new Error('Username must be at most 24 characters');
    }

    const updateData: any = {};
    if (trimmedUsername !== undefined) {
      updateData.username = trimmedUsername;
    }
    if (input.bio !== undefined) updateData.bio = input.bio;
    if (input.avatar !== undefined) {
      updateData.avatar_url = input.avatar;
    }
    if (input.coverImage !== undefined) {
      const safe = stripBlobUrlForApi(input.coverImage) ?? null;
      updateData.cover_url = safe;
    }
    if (input.tag !== undefined) {
      if (input.tag === null || input.tag.trim() === '') {
        const err = new Error('Tag is required');
        (err as Error & { code: string }).code = 'TAG_REQUIRED';
        throw err;
      }
      const trimmedTag = input.tag.trim();
      const tagRe = new RegExp(`^[a-zA-Z0-9_]{${PROFILE_TAG_MIN_LENGTH},${PROFILE_TAG_MAX_LENGTH}}$`);
      if (!tagRe.test(trimmedTag)) {
        const err = new Error('TAG_VALIDATION');
        (err as Error & { code: string }).code = 'TAG_VALIDATION';
        throw err;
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
      if (existingTag) {
        const err = new Error('Tag is already taken');
        (err as Error & { code: string }).code = 'TAG_TAKEN';
        throw err;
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
    const header = await getProfileHeader(effectiveUserId);
    return { ...header, articles: [], comments: [], bookmarks: [] };
  } catch (error: any) {
    logger.error('Error in updateProfile', error);
    throw error;
  }
}

/**
 * Обновить профиль пользователя (возвращает User для обратной совместимости).
 */
export async function updateUserProfile(
  input: {
    username?: string;
    bio?: string;
    avatar?: string | null;
    coverImage?: string | null;
    tag?: string | null;
  },
): Promise<void> {
  await updateProfile(input, undefined);
}

export async function updateProfilePromo(input: {
  promoEnabled?: boolean;
  promoTitle?: string | null;
  promoDescription?: string | null;
  promoLinkUrl?: string | null;
  promoBannerUrl?: string | null;
}): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const updateData: Record<string, any> = {};
  if (input.promoEnabled !== undefined) updateData.promo_enabled = input.promoEnabled;
  if (input.promoTitle !== undefined) updateData.promo_title = input.promoTitle;
  if (input.promoDescription !== undefined) updateData.promo_description = input.promoDescription;
  if (input.promoLinkUrl !== undefined) updateData.promo_link_url = input.promoLinkUrl;
  if (input.promoBannerUrl !== undefined) {
    updateData.promo_banner_url = stripBlobUrlForApi(input.promoBannerUrl) ?? input.promoBannerUrl;
  }

  const { error } = await supabase
    .from('profiles')
    .update(updateData)
    .eq('id', user.id);
  if (error) throw error;
}

/**
 * Поиск пользователей по тегу (для приглашения в коллекции)
 * tag — точное совпадение или начало строки (например "algo" найдёт "algowizard")
 */
export async function searchProfilesByTag(tagQuery: string, limit: number = 20): Promise<Array<{
  id: string;
  username: string;
  tag?: string;
  avatar?: string;
}>> {
  try {
    const q = (tagQuery || '').trim();
    if (q.length < 2) return [];

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, tag, avatar')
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
      tag: p.tag,
      avatar_url: p.avatar_url,
    }));
  } catch (e) {
    logger.warn('[searchProfilesByTag] Unexpected error:', e);
    return [];
  }
}

/** Profile header + stats only. For initial load; tab data loaded lazily via getProfile* functions. */
export interface ProfileHeaderResult {
  user: UserProfile['user'] & {
    /** Whether user has an active, non-expired paid subscription (Voyager). */
    hasActiveSubscription?: boolean;
  };
  stats: UserProfile['stats'];
  highlights: UserProfile['highlights'];
}

/**
 * Lightweight helper to check if user has an active subscription.
 * Uses SQL function check_user_subscription(p_user_id uuid) via RPC.
 * Returns false on any error to avoid breaking profile rendering.
 */
async function getUserHasActiveSubscription(userId: string): Promise<boolean> {
  if (!userId) return false;

  try {
    const { data, error } = await supabase.rpc('check_user_subscription', {
      p_user_id: userId,
    });

    if (error) {
      logger.warn('[getUserHasActiveSubscription] RPC error:', error);
      return false;
    }

    return Boolean(data);
  } catch (err) {
    logger.warn('[getUserHasActiveSubscription] Unexpected error:', err);
    return false;
  }
}

/**
 * Get profile header and stats only (no article/comment/bookmark lists).
 * Use with getProfileArticles, getProfileUnifiedComments for tab data.
 */
export async function getProfileHeader(userId: string, realmId?: string | null): Promise<ProfileHeaderResult> {
  // Запускаем оба запроса параллельно для лучшей производительности
  const [profile, hasActiveSubscription] = await Promise.allSettled([
    getUserProfile(userId, realmId, { lists: false }),
    getUserHasActiveSubscription(userId).catch(() => false) // Ошибки не должны ломать загрузку профиля
  ]);

  const profileData = profile.status === 'fulfilled' ? profile.value : null;
  const subscriptionData = hasActiveSubscription.status === 'fulfilled' ? hasActiveSubscription.value : false;

  if (!profileData) {
    throw new Error('Profile not found');
  }

  return {
    user: {
      ...profileData.user,
      hasActiveSubscription: subscriptionData,
    },
    stats: profileData.stats,
    highlights: profileData.highlights,
  };
}

export interface GetProfileListParams {
  userId: string;
  realmId?: string | null;
  limit?: number;
  offset?: number;
}

/**
 * Articles by profile author in realm (for profile tab).
 * Переписано с использованием оптимизированного RPC API
 */
export async function getProfileArticles(params: GetProfileListParams): Promise<Article[]> {
  const { userId, realmId, limit = 50, offset = 0 } = params;
  
  try {
    // Используем новый оптимизированный API
    const { getUserArticlesFormatted } = await import('./user-articles');
    
    const articles = await getUserArticlesFormatted(userId, {
      realmId,
      limit,
      offset,
      includeDrafts: false // Только опубликованные статьи для профиля
    });
    
    logger.debug('[getProfileArticles] Success - articles count:', articles.length);
    
    return articles;
  } catch (error) {
    logger.error('[getProfileArticles] Error:', error);
    return [];
  }
}


const PROFILE_COMMENTS_LIMIT = 50;

/**
 * Unified comments: article comments + post comments + discussion replies by author, scoped by realm.
 */
export async function getProfileUnifiedComments(params: GetProfileListParams): Promise<ProfileUnifiedComment[]> {
  const { userId, realmId, limit = PROFILE_COMMENTS_LIMIT } = params;
  const realmFilter = Boolean(realmId);

  const [articleCommentsRes, postCommentsRes, discussionRepliesRes] = await Promise.all([
    supabase
      .from('comments')
      .select(`
        id,
        text,
        created_at,
        article:articles!comments_article_id_fkey (
          id,
          title,
          realm_id,
          published_at
        )
      `)
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('post_comments')
      .select(`
        id,
        content,
        created_at,
        post:posts!post_comments_post_id_fkey (
          id,
          title,
          content,
          realm_id
        )
      `)
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('discussion_replies')
      .select(`
        id,
        content,
        created_at,
        discussion:discussions!discussion_replies_discussion_id_fkey (
          id,
          title,
          realm_id
        )
      `)
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
  ]);

  const articleRows = articleCommentsRes.data || [];
  const postRows = postCommentsRes.data || [];
  const discussionRows = discussionRepliesRes.data || [];

  if (articleCommentsRes.error) logger.error('[getProfileUnifiedComments] article comments:', articleCommentsRes.error);
  if (postCommentsRes.error) logger.error('[getProfileUnifiedComments] post comments:', postCommentsRes.error);
  if (discussionRepliesRes.error) logger.error('[getProfileUnifiedComments] discussion replies:', discussionRepliesRes.error);

  const isValidArticle = (a: any) => a?.id && a?.published_at;
  const list: ProfileUnifiedComment[] = [];

  for (const c of articleRows) {
    const article = (c as any).article;
    if (!isValidArticle(article)) continue;
    if (realmFilter && article.realm_id !== realmId) continue;
    list.push({
      id: String((c as any).id),
      targetType: 'article',
      targetId: String(article.id),
      targetTitle: article.title || '',
      targetPath: `/community/articles/${article.id}`,
      createdAt: (c as any).created_at,
      text: (c as any).text || '',
    });
  }
  for (const c of postRows) {
    const post = (c as any).post;
    if (!post?.id) continue;
    if (realmFilter && post.realm_id !== realmId) continue;
    list.push({
      id: String((c as any).id),
      targetType: 'post',
      targetId: String(post.id),
      targetTitle: (post.title || post.content || '').slice(0, 80),
      targetPath: `/community/posts/${post.id}`,
      createdAt: (c as any).created_at,
      text: (c as any).content || '',
    });
  }
  for (const r of discussionRows) {
    const discussion = (r as any).discussion;
    if (!discussion?.id) continue;
    if (realmFilter && discussion.realm_id !== realmId) continue;
    list.push({
      id: String((r as any).id),
      targetType: 'discussion',
      targetId: String(discussion.id),
      targetTitle: discussion.title || '',
      targetPath: `/community/discussions/${discussion.id}`,
      createdAt: (r as any).created_at,
      text: (r as any).content || '',
    });
  }

  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return list.slice(0, limit);
}
