/**
 * Shared query options and query key factories for TanStack Query.
 * Use these instead of magic numbers and raw key arrays for consistent cache and invalidation.
 */

/** Default stale time: 5 minutes */
export const DEFAULT_STALE_TIME = 5 * 60 * 1000;

/** Default gc time: 10 minutes (hubs, etc.) */
export const DEFAULT_GC_TIME = 10 * 60 * 1000;

/** Long gc time: 30 minutes (lists, feeds) */
export const LONG_GC_TIME = 30 * 60 * 1000;

export const queryKeys = {
  subscribedHubIds: () => ['subscribed-hub-ids'] as const,
  hubGroupsWithHubs: () => ['hub-groups-with-hubs'] as const,
  hubBySlug: (slug: string) => ['hub-by-slug', slug] as const,
  articles: () => ['articles'] as const,
  articlesHub: (hubId: string | undefined) => ['articles', 'hub', hubId] as const,
  posts: () => ['posts'] as const,
  postsList: (page: number, pageSize: number, sort: string, searchQuery: string, tagFilter: string | null, userId: string | undefined) =>
    ['posts', page, pageSize, sort, searchQuery, tagFilter, userId] as const,
  postsHub: (hubId: string | undefined) => ['posts', 'hub', hubId] as const,
  subscribedHubs: () => ['subscribed-hubs'] as const,
  article: (id: string, userId?: string | null) => (userId ? ['article', id, userId] : ['article', id]) as const,
  trendingArticlesSnapshot: (period: string, userId?: string | null) => ['trending-articles-snapshot', period, userId] as const,
  trendingAuthorsSnapshot: (period: string) => ['trending-authors-snapshot', period] as const,
  /** Prefix for invalidation (matches all periods/users) */
  trendingArticlesSnapshotPrefix: () => ['trending-articles-snapshot'] as const,
  trendingAuthorsSnapshotPrefix: () => ['trending-authors-snapshot'] as const,
} as const;
