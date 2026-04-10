/**
 * Shared query options and query key factories for TanStack Query.
 * Use these instead of magic numbers and raw key arrays for consistent cache and invalidation.
 */

import type { NotificationType } from '@/types/notification';

/** Filter params for notifications list (URL → API). Use prefix ['notifications'] for invalidation. */
export interface NotificationsListFilter {
  filter?: 'all' | 'unread' | 'read';
  type?: NotificationType;
}

/** Default stale time: 5 minutes */
export const DEFAULT_STALE_TIME = 5 * 60 * 1000;

/** Default gc time: 10 minutes (hubs, etc.) */
export const DEFAULT_GC_TIME = 10 * 60 * 1000;

/** Long gc time: 30 minutes (lists, feeds) */
export const LONG_GC_TIME = 30 * 60 * 1000;

/** Notifications: short stale so badge/list stay fresh; gc same as other lists */
export const NOTIFICATIONS_STALE_TIME = 5 * 1000; // 5 seconds
export const NOTIFICATIONS_GC_TIME = LONG_GC_TIME;

/** Realm slug for cache scoping (it | science | life); use '' when not in realm route. */
export type RealmKey = string

const R = (rk?: RealmKey): RealmKey => rk ?? ''

export const queryKeys = {
  realms: () => ['realms'] as const,
  subscribedHubIds: (realmKey?: RealmKey) => ['subscribed-hub-ids', R(realmKey)] as const,
  hubGroupsWithHubs: (realmKey?: RealmKey) => ['hub-groups-with-hubs', R(realmKey)] as const,
  hubBySlug: (realmKey: RealmKey | undefined, slug: string) => ['hub-by-slug', R(realmKey), slug] as const,
  hubById: (id: string) => ['hub-by-id', id] as const,
  articles: (realmKey?: RealmKey) => ['articles', R(realmKey)] as const,
  articlesHub: (realmKey: RealmKey | undefined, hubId: string | undefined, sort?: string) =>
    ['articles', R(realmKey), 'hub', hubId, sort] as const,
  posts: (realmKey?: RealmKey) => ['posts', R(realmKey)] as const,
  postsList: (
    realmKey: RealmKey | undefined,
    page: number,
    pageSize: number,
    sort: string,
    searchQuery: string,
    tagFilter: string | null,
    userId: string | undefined
  ) => ['posts', R(realmKey), page, pageSize, sort, searchQuery, tagFilter, userId] as const,
  postsHub: (realmKey: RealmKey | undefined, hubId: string | undefined, sort?: string) =>
    ['posts', R(realmKey), 'hub', hubId, sort] as const,
  postsBlog: (blogId: string) => ['posts', 'blog', blogId] as const,
  /** Single post by id; realmKey optional for cache scoping. */
  post: (id: string, realmKey?: RealmKey) => ['post', id, R(realmKey)] as const,
  /** Popular posts for sidebar (same key in PostsPage and SidebarPopularPosts). */
  sidebarPopularPosts: (realmKey?: RealmKey) => ['sidebar-popular-posts', R(realmKey)] as const,
  blogBySlug: (realmKey: RealmKey | undefined, slug: string) => ['blog-by-slug', R(realmKey), slug] as const,
  /** Catalog of blogs (list with search, hubIds, sort, page). Invalidate via blogsPrefix() after create/update/delete. */
  blogsCatalog: (
    realmKey: RealmKey | undefined,
    searchQuery: string,
    hubIds: string[],
    sort: string,
    page: number
  ) => ['blogs', 'catalog', R(realmKey), searchQuery, [...hubIds].sort().join(','), sort, page] as const,
  /** Prefix for invalidation (catalog and any other blog list). */
  blogsPrefix: () => ['blogs'] as const,
  subscribedBlogs: (realmKey?: RealmKey) => ['subscribed-blogs', R(realmKey)] as const,
  subscribedBlogsPrefix: () => ['subscribed-blogs'] as const,
  /** Blogs owned by current user (for sidebar and create-post). Invalidate after create/update/delete blog. */
  ownedBlogs: (realmKey?: RealmKey) => ['owned-blogs', R(realmKey)] as const,
  ownedBlogsPrefix: () => ['owned-blogs'] as const,
  subscribedHubs: (realmKey?: RealmKey) => ['subscribed-hubs', R(realmKey)] as const,
  article: (id: string, userId?: string | null) => (userId ? ['article', id, userId] : ['article', id]),
  trendingArticlesSnapshot: (realmKey: RealmKey | undefined, period: string, userId?: string | null) =>
    ['trending-articles-snapshot', R(realmKey), period, userId] as const,
  trendingAuthorsSnapshot: (realmKey: RealmKey | undefined, period: string) =>
    ['trending-authors-snapshot', R(realmKey), period] as const,
  /** Prefix for invalidation (matches all periods/users) */
  trendingArticlesSnapshotPrefix: (realmKey?: RealmKey) => ['trending-articles-snapshot', R(realmKey)] as const,
  trendingAuthorsSnapshotPrefix: (realmKey?: RealmKey) => ['trending-authors-snapshot', R(realmKey)] as const,
  /** Prefix for invalidation (matches all realm variants) */
  articlesPrefix: () => ['articles'] as const,
  forYou: (page?: number) => (page != null ? ['for-you', page] : ['for-you']),
  postsPrefix: () => ['posts'] as const,
  hubGroupsWithHubsPrefix: () => ['hub-groups-with-hubs'] as const,
  subscribedHubIdsPrefix: () => ['subscribed-hub-ids'] as const,
  subscribedHubsPrefix: () => ['subscribed-hubs'] as const,
  /** Prefix for invalidation (matches all list variants and unread count) */
  notificationsPrefix: () => ['notifications'] as const,
  notificationsList: (filter?: NotificationsListFilter) => ['notifications', 'list', filter ?? {}] as const,
  notificationsUnreadCount: () => ['notifications', 'unreadCount'] as const,
  notificationPreferences: () => ['notifications', 'preferences'] as const,
  /** Profile header for hover card preview; invalidate after follow/unfollow if needed. */
  profileHeader: (userId: string, realmKey?: RealmKey) => ['profile-header', userId, R(realmKey)] as const,
  /** Current user's follow status for another user; for Follow button in user hover card. */
  followStatus: (followingId: string) => ['follow-status', followingId] as const,
  /** User articles - raw format from RPC */
  userArticles: (userId: string | undefined, options?: any) => 
    userId ? ['user-articles', userId, options ?? {}] as const : ['user-articles'] as const,
  /** User articles - formatted as Article type */
  userArticlesFormatted: (userId: string | undefined, options?: any) => 
    userId ? ['user-articles-formatted', userId, options ?? {}] as const : ['user-articles-formatted'] as const,
  /** User articles stats */
  userArticlesStats: (userId: string | undefined, realmId?: string | null, includeDrafts?: boolean) => 
    userId ? ['user-articles-stats', userId, realmId ?? 'all', includeDrafts ?? false] as const : ['user-articles-stats'] as const,
  /** User articles complete (articles + stats) */
  userArticlesComplete: (userId: string | undefined, options?: any) => 
    userId ? ['user-articles-complete', userId, options ?? {}] as const : ['user-articles-complete'] as const,
  
  /** User blogs - raw format from RPC */
  userBlogs: (userId: string | undefined, options?: any) => 
    userId ? ['user-blogs', userId, options ?? {}] as const : ['user-blogs'] as const,
  /** User blogs stats */
  userBlogsStats: (userId: string | undefined, realmId?: string | null, includeDrafts?: boolean) => 
    userId ? ['user-blogs-stats', userId, realmId ?? 'all', includeDrafts ?? false] as const : ['user-blogs-stats'] as const,
  /** User blogs complete (blogs + stats) */
  userBlogsComplete: (userId: string | undefined, options?: any) => 
    userId ? ['user-blogs-complete', userId, options ?? {}] as const : ['user-blogs-complete'] as const,
  
  /** User discussions - raw format from RPC */
  userDiscussions: (userId: string | undefined, options?: any) => 
    userId ? ['user-discussions', userId, options ?? {}] as const : ['user-discussions'] as const,
  /** User discussions - formatted as Discussion type */
  userDiscussionsFormatted: (userId: string | undefined, options?: any) => 
    userId ? ['user-discussions-formatted', userId, options ?? {}] as const : ['user-discussions-formatted'] as const,
  /** User discussions stats */
  userDiscussionsStats: (userId: string | undefined, realmId?: string | null, includeDrafts?: boolean) => 
    userId ? ['user-discussions-stats', userId, realmId ?? 'all', includeDrafts ?? false] as const : ['user-discussions-stats'] as const,
  /** User discussions complete (discussions + stats) */
  userDiscussionsComplete: (userId: string | undefined, options?: any) => 
    userId ? ['user-discussions-complete', userId, options ?? {}] as const : ['user-discussions-complete'] as const,
  
  /** Complete user profile (articles + blogs + discussions) */
  userProfileComplete: (userId: string | undefined, options?: any) => 
    userId ? ['user-profile-complete', userId, options ?? {}] as const : ['user-profile-complete'] as const,
  /** Complete user profile stats */
  userProfileStats: (userId: string | undefined, realmId?: string | null, includeDrafts?: boolean) => 
    userId ? ['user-profile-stats', userId, realmId ?? 'all', includeDrafts ?? false] as const : ['user-profile-stats'] as const,
} as const;
