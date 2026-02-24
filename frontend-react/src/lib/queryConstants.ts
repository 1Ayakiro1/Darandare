/**
 * Shared query options and query key factories for TanStack Query.
 * Use these instead of magic numbers and raw key arrays for consistent cache and invalidation.
 */

import type { NotificationType } from '@/types/notification';

/** Filter params for notifications list (URL → API). Use prefix ['notifications'] for invalidation. */
export interface NotificationsListFilter {
  filter?: 'all' | 'unread';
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

export const queryKeys = {
  subscribedHubIds: () => ['subscribed-hub-ids'] as const,
  hubGroupsWithHubs: () => ['hub-groups-with-hubs'] as const,
  hubBySlug: (slug: string) => ['hub-by-slug', slug] as const,
  hubById: (id: string) => ['hub-by-id', id] as const,
  articles: () => ['articles'] as const,
  articlesHub: (hubId: string | undefined, sort?: string) => ['articles', 'hub', hubId, sort] as const,
  posts: () => ['posts'] as const,
  postsList: (page: number, pageSize: number, sort: string, searchQuery: string, tagFilter: string | null, userId: string | undefined) =>
    ['posts', page, pageSize, sort, searchQuery, tagFilter, userId] as const,
  postsHub: (hubId: string | undefined, sort?: string) => ['posts', 'hub', hubId, sort] as const,
  postsChannel: (channelId: string) => ['posts', 'channel', channelId] as const,
  channelBySlug: (slug: string) => ['channel-by-slug', slug] as const,
  subscribedChannels: () => ['subscribed-channels'] as const,
  subscribedHubs: () => ['subscribed-hubs'] as const,
  article: (id: string, userId?: string | null) => (userId ? ['article', id, userId] : ['article', id]) as const,
  trendingArticlesSnapshot: (period: string, userId?: string | null) => ['trending-articles-snapshot', period, userId] as const,
  trendingAuthorsSnapshot: (period: string) => ['trending-authors-snapshot', period] as const,
  /** Prefix for invalidation (matches all periods/users) */
  trendingArticlesSnapshotPrefix: () => ['trending-articles-snapshot'] as const,
  trendingAuthorsSnapshotPrefix: () => ['trending-authors-snapshot'] as const,
  /** Prefix for invalidation (matches all list variants and unread count) */
  notificationsPrefix: () => ['notifications'] as const,
  notificationsList: (filter?: NotificationsListFilter) => ['notifications', 'list', filter ?? {}] as const,
  notificationsUnreadCount: () => ['notifications', 'unreadCount'] as const,
} as const;
