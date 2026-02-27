/**
 * For You feed API — unified articles + posts + discussions from all realms.
 * Uses RPC for_you_feed(p_user_id, p_limit, p_offset) which returns full payloads per type.
 * We transform payloads with existing transformArticle/transformPost/transformDiscussion
 * so the UI can render native ArticleCard, PostCard, DiscussionCard.
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { transformArticle } from '@/api/articles';
import { transformPost } from '@/api/posts';
import { transformDiscussion } from '@/api/discussions';
import type { ForYouFeedItem, ForYouFeedResponse } from '@/types/forYou';

function mapRow(row: Record<string, unknown>, userId: string | null): ForYouFeedItem | null {
  const contentType = (row.content_type as string) ?? 'article';
  const payload = row.payload as Record<string, unknown> | null;
  const realmId = row.realm_id != null ? String(row.realm_id) : null;

  if (!payload) return null;

  try {
    if (contentType === 'article') {
      const article = transformArticle(payload, userId ?? undefined);
      return { type: 'article', realmId, data: article };
    }
    if (contentType === 'post') {
      const post = transformPost(payload);
      return { type: 'post', realmId, data: post };
    }
    if (contentType === 'discussion') {
      const discussion = transformDiscussion(payload);
      return { type: 'discussion', realmId, data: discussion };
    }
  } catch (e) {
    logger.error('[getForYouFeed] transform failed:', { contentType, id: row.id, error: e });
    return null;
  }
  return null;
}

export interface GetForYouFeedParams {
  page?: number;
  pageSize?: number;
}

/**
 * Fetch For You feed (articles + posts + discussions from all realms), newest first.
 * Returns native Article | Post | Discussion per item for native card rendering.
 */
export async function getForYouFeed(params?: GetForYouFeedParams): Promise<ForYouFeedResponse> {
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase.rpc('for_you_feed', {
    p_user_id: user?.id ?? null,
    p_limit: pageSize,
    p_offset: offset,
  });

  if (error) {
    logger.error('[getForYouFeed] RPC error:', error);
    throw error;
  }

  const rows = Array.isArray(data) ? data : [];
  const total = rows[0]?.total_count != null ? Number(rows[0].total_count) : 0;
  const items = rows
    .map((row: Record<string, unknown>) => mapRow(row, user?.id ?? null))
    .filter((item): item is ForYouFeedItem => item != null);

  return { data: items, total };
}
