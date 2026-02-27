/**
 * For You feed: discriminated union of native content for native cards.
 * RPC for_you_feed returns payload per type; we transform to Article | Post | Discussion.
 */
import type { Article } from '@/types/article';
import type { Post } from '@/types/post';
import type { Discussion } from '@/types/discussion';

export type ForYouItemType = 'article' | 'post' | 'discussion';

export type ForYouFeedItem =
  | { type: 'article'; realmId: string | null; data: Article }
  | { type: 'post'; realmId: string | null; data: Post }
  | { type: 'discussion'; realmId: string | null; data: Discussion };

export interface ForYouFeedResponse {
  data: ForYouFeedItem[];
  total: number;
}
