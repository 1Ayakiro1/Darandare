/**
 * Profile API using Supabase REST API
 * Supports realm_profiles (per-realm) with fallback to profiles when realmId omitted or no row.
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { stripBlobUrlForApi } from '@/lib/r2-url-helper';
import { NICKNAME_MAX_LENGTH, PROFILE_TAG_MIN_LENGTH, PROFILE_TAG_MAX_LENGTH } from '@/lib/profile-constants';
import type { UserProfile, ProfileUnifiedComment } from '@/types/profile';
import type { Article } from '@/types/article';
import type { Post } from '@/types/post';
import type { Discussion } from '@/types/discussion';
import { transformArticle } from './articles';
import { getPostsByAuthor } from './posts';
import { getDiscussionsByAuthor } from './discussions';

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

const PROFILE_STATS_IDS_LIMIT = 5000;

/**
 * Count-only stats for profile tab badges: unified comments (article + post + discussion).
 * Bookmarks are not exposed in profile; use getBookmarksCount() for current user only.
 * Realm-scoped when realmId is provided.
 */
async function getProfileStatsCounts(
  userId: string,
  realmId?: string
): Promise<{ unifiedCommentsCount: number; bookmarksCount: number }> {
  const hasRealm = Boolean(realmId);

  if (!hasRealm) {
    const [commentsRes, postCommentsRes, discussionRepliesRes] = await Promise.all([
      supabase.from('comments').select('id', { count: 'exact', head: true }).eq('author_id', userId),
      supabase.from('post_comments').select('id', { count: 'exact', head: true }).eq('author_id', userId),
      supabase.from('discussion_replies').select('id', { count: 'exact', head: true }).eq('author_id', userId),
    ]);
    const unifiedCommentsCount =
      (commentsRes.count ?? 0) + (postCommentsRes.count ?? 0) + (discussionRepliesRes.count ?? 0);
    return { unifiedCommentsCount, bookmarksCount: 0 };
  }

  const [articleIdsRes, postIdsRes, discussionIdsRes] = await Promise.all([
    supabase
      .from('articles')
      .select('id')
      .eq('realm_id', realmId!)
      .not('published_at', 'is', null)
      .limit(PROFILE_STATS_IDS_LIMIT),
    supabase.from('posts').select('id').eq('realm_id', realmId!).limit(PROFILE_STATS_IDS_LIMIT),
    supabase.from('discussions').select('id').eq('realm_id', realmId!).limit(PROFILE_STATS_IDS_LIMIT),
  ]);

  const articleIds = (articleIdsRes.data || []).map((r: any) => r.id);
  const postIds = (postIdsRes.data || []).map((r: any) => r.id);
  const discussionIds = (discussionIdsRes.data || []).map((r: any) => r.id);

  let articleCommentsCount = 0;
  let postCommentsCount = 0;
  let discussionRepliesCount = 0;

  if (articleIds.length > 0) {
    const res = await supabase
      .from('comments')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', userId)
      .in('article_id', articleIds);
    articleCommentsCount = res.count ?? 0;
  }
  if (postIds.length > 0) {
    const res = await supabase
      .from('post_comments')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', userId)
      .in('post_id', postIds);
    postCommentsCount = res.count ?? 0;
  }
  if (discussionIds.length > 0) {
    const res = await supabase
      .from('discussion_replies')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', userId)
      .in('discussion_id', discussionIds);
    discussionRepliesCount = res.count ?? 0;
  }

  const unifiedCommentsCount = articleCommentsCount + postCommentsCount + discussionRepliesCount;
  return { unifiedCommentsCount, bookmarksCount: 0 };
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

export interface GetUserProfileOptions {
  /** When false, skip fetching articles/comments/bookmarks; return empty arrays and stats from count queries only. Default true. */
  lists?: boolean;
}

/**
 * Получить профиль пользователя.
 * When realmId is provided: reads from realm_profiles, fallback to profiles if no row; filters articles/comments/bookmarks by realm.
 * When realmId is omitted: current behavior (profiles only).
 * When options.lists is false: only fetches profile row, follows, and counts (no article/comment/bookmark lists).
 */
export async function getUserProfile(
  userId: string,
  realmId?: string | null,
  options?: GetUserProfileOptions
): Promise<UserProfile> {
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
          .select('role, followers_count, promo_enabled, promo_title, promo_description, promo_link_url, promo_banner_url')
          .eq('id', profileUuid)
          .maybeSingle();
        role = (profileRow as any)?.role;
        followersCountFromProfile = (profileRow as any)?.followers_count ?? null;
        profile.promo_enabled = (profileRow as any)?.promo_enabled ?? false;
        profile.promo_title = (profileRow as any)?.promo_title ?? null;
        profile.promo_description = (profileRow as any)?.promo_description ?? null;
        profile.promo_link_url = (profileRow as any)?.promo_link_url ?? null;
        profile.promo_banner_url = (profileRow as any)?.promo_banner_url ?? null;
      }
      if (!profile) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select(
            'id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url, promo_enabled, promo_title, promo_description, promo_link_url, promo_banner_url'
          )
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
        .select(
          'id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url, promo_enabled, promo_title, promo_description, promo_link_url, promo_banner_url'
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
          .select(
            'id, username, role, bio, tag, avatar, cover_image, created_at, followers_count, avatar_url, cover_url, promo_enabled, promo_title, promo_description, promo_link_url, promo_banner_url'
          )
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

    const skipLists = options?.lists === false;

    if (skipLists) {
      const articlesCountQuery = supabase
        .from('articles')
        .select('id', { count: 'exact', head: true })
        .eq('author_id', profileUuid)
        .not('published_at', 'is', null);
      const articlesCountQueryRealm = realmId ? articlesCountQuery.eq('realm_id', realmId) : articlesCountQuery;

      const [articlesCountRes, followingRes, followersRes] = await Promise.all([
        articlesCountQueryRealm,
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

      const publishedArticlesCount = articlesCountRes.count ?? 0;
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
        realmId ?? undefined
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
        normalizeStr(profile.avatar) ||
        normalizeStr(profile.avatar_url) ||
        normalizeStr((profile as any).avatarUrl) ||
        normalizeStr((profile as any).avatar_url) ||
        normalizeStr((profile as any).avatar) ||
        normalizeStr((profile as any).photo_url) ||
        null;
      const normalizedCover =
        normalizeStr(profile.cover_image) ||
        normalizeStr(profile.cover_url) ||
        normalizeStr((profile as any).coverImageUrl) ||
        normalizeStr((profile as any).coverImage) ||
        normalizeStr((profile as any).cover_image) ||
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
      realmId ?? undefined
    );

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

    const trimmedUsername = input.username !== undefined ? input.username.trim() : undefined;
    if (trimmedUsername !== undefined && trimmedUsername.length > NICKNAME_MAX_LENGTH) {
      throw new Error('Nickname must be at most 24 characters');
    }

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
        username: trimmedUsername !== undefined ? trimmedUsername : (base.username ?? null),
        nickname: trimmedUsername !== undefined ? trimmedUsername : (base.nickname ?? base.username ?? null),
        tag: base.tag ?? null,
        bio: input.bio !== undefined ? input.bio : (base.bio ?? null),
        avatar: input.avatar !== undefined ? input.avatar : (base.avatar ?? null),
        cover_image: input.coverImage !== undefined ? stripBlobUrlForApi(input.coverImage) ?? null : (base.cover_image ?? null),
        created_at: base.created_at,
        updated_at: new Date().toISOString(),
      };
      if (input.tag !== undefined) {
        const trimmedTag = input.tag.trim();
        const tagRe = new RegExp(`^[a-zA-Z0-9_]{${PROFILE_TAG_MIN_LENGTH},${PROFILE_TAG_MAX_LENGTH}}$`);
        if (!tagRe.test(trimmedTag)) {
          const err = new Error('TAG_VALIDATION');
          (err as Error & { code: string }).code = 'TAG_VALIDATION';
          throw err;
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
        if (existingTag) {
          const err = new Error('Tag is already taken');
          (err as Error & { code: string }).code = 'TAG_TAKEN';
          throw err;
        }
        row.tag = trimmedTag;
      }

      const { error } = await supabase.from('realm_profiles').upsert(row as any, {
        onConflict: 'user_id,realm_id',
      });
      if (error) {
        logger.error('Error updating realm_profiles', error);
        throw error;
      }
      // Display name is also synced to profiles by DB trigger (064_sync_realm_profile_display_name_to_profiles) so comments, notifications, posts use the new name. Client update below is a fallback if trigger not yet applied.
      if (trimmedUsername !== undefined) {
        const { error: profileSyncError } = await supabase
          .from('profiles')
          .update({ username: trimmedUsername, nickname: trimmedUsername })
          .eq('id', effectiveUserId);
        if (profileSyncError) {
          logger.warn('Failed to sync display name to profiles (realm update succeeded; trigger may still have synced)', profileSyncError);
        }
      }
      const header = await getProfileHeader(effectiveUserId, realmId);
      return { ...header, articles: [], comments: [], bookmarks: [] };
    }

    const updateData: any = {};
    if (trimmedUsername !== undefined) {
      updateData.username = trimmedUsername;
      updateData.nickname = trimmedUsername;
    }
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
    const header = await getProfileHeader(effectiveUserId, undefined);
    return { ...header, articles: [], comments: [], bookmarks: [] };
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
): Promise<void> {
  await updateProfile(input, undefined, realmId);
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
 * Use with getProfileArticles, getProfilePosts, getProfileDiscussions, getProfileUnifiedComments for tab data.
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
 */
export async function getProfileArticles(params: GetProfileListParams): Promise<Article[]> {
  const { userId, realmId, limit = 50, offset = 0 } = params;
  let query = supabase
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
    .eq('author_id', userId)
    .not('published_at', 'is', null)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (realmId) query = query.eq('realm_id', realmId);
  const { data, error } = await query;
  if (error) {
    logger.error('[getProfileArticles] Error:', error);
    return [];
  }
  const filtered = (data || []).filter((a: any) => !a.deleted_at && a.published_at);
  return filtered.map((a: any) => transformArticle(a, undefined));
}

/**
 * Posts by profile author in realm (for profile tab).
 */
export async function getProfilePosts(params: GetProfileListParams): Promise<Post[]> {
  const { userId, realmId, limit = 50, offset = 0 } = params;
  const { posts } = await getPostsByAuthor(userId, { realmId, limit, offset });
  return posts;
}

/**
 * Discussions by profile author in realm (for profile tab).
 */
export async function getProfileDiscussions(params: GetProfileListParams): Promise<Discussion[]> {
  const { userId, realmId, limit = 50, offset = 0 } = params;
  const { discussions } = await getDiscussionsByAuthor(userId, { realmId, limit, offset });
  return discussions;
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
