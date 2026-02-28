/**
 * Hubs API: feed taxonomy (groups → hubs) and user subscriptions
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { DEFAULT_STALE_TIME, DEFAULT_GC_TIME, queryKeys } from '@/lib/queryConstants';
import type { HubGroup, HubWithSubscription, HubRef, HubWithDetails } from '@/types/hub';

/** Fetch hub groups with hubs and current user's subscription status. Pass realmId to scope to a realm. */
export async function getHubGroupsWithHubs(realmId?: string | null): Promise<HubGroup[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const groupsQuery = supabase
    .from('hub_groups')
    .select('id, name, slug, sort_order')
    .order('sort_order', { ascending: true });
  if (realmId) {
    groupsQuery.eq('realm_id', realmId);
  }
  const { data: groups, error: groupsError } = await groupsQuery;

  if (groupsError) {
    logger.error('[hubs] getHubGroupsWithHubs groups', groupsError);
    throw groupsError;
  }

  if (!groups?.length) {
    return [];
  }

  const hubsQuery = supabase
    .from('hubs')
    .select('id, group_id, name, slug, description, sort_order, image_url')
    .order('sort_order', { ascending: true });
  if (realmId) {
    hubsQuery.eq('realm_id', realmId);
  }
  const { data: hubs, error: hubsError } = await hubsQuery;

  if (hubsError) {
    logger.error('[hubs] getHubGroupsWithHubs hubs', hubsError);
    throw hubsError;
  }

  const { data: countRows } = await supabase.rpc('get_hub_subscriber_counts', {
    p_realm_id: realmId ?? null,
  });
  const subscribersCountMap = new Map<string, number>();
  if (Array.isArray(countRows)) {
    countRows.forEach((r: { hub_id: string; subscribers_count: number }) => {
      subscribersCountMap.set(String(r.hub_id), Number(r.subscribers_count));
    });
  }

  let subscribedHubIds: Set<string> = new Set();
  if (user?.id) {
    const { data: subs } = await supabase
      .from('user_hub_subscriptions')
      .select('hub_id')
      .eq('user_id', user.id);
    if (subs) {
      subscribedHubIds = new Set(subs.map((s) => String(s.hub_id)));
    }
  }

  const hubList = (hubs || []).map((h) => ({
    id: String(h.id),
    name: h.name,
    slug: h.slug,
    description: h.description ?? null,
    sort_order: h.sort_order,
    group_id: String(h.group_id),
    image_url: (h as { image_url?: string }).image_url ?? null,
    subscribers_count: subscribersCountMap.get(String(h.id)) ?? 0,
    subscribed: subscribedHubIds.has(String(h.id)),
  })) as HubWithSubscription[];

  return (groups || []).map((g) => ({
    id: String(g.id),
    name: g.name,
    slug: g.slug,
    sort_order: g.sort_order,
    hubs: hubList.filter((h) => h.group_id === String(g.id)),
  })) as HubGroup[];
}

/** Toggle subscription to a hub; returns { subscribed, hub_id } */
export async function toggleHubSubscription(
  hubId: string
): Promise<{ subscribed: boolean; hub_id: string }> {
  const { data, error } = await supabase.rpc('toggle_hub_subscription', {
    p_hub_id: hubId,
  });
  if (error) {
    logger.error('[hubs] toggleHubSubscription', error);
    throw error;
  }
  const result = data as { subscribed: boolean; hub_id: string };
  return {
    subscribed: result.subscribed,
    hub_id: String(result.hub_id),
  };
}

/** Get list of hub IDs the current user is subscribed to. When realmId is set, only hubs in that realm are returned. */
export async function getSubscribedHubIds(realmId?: string | null): Promise<string[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) return [];

  const { data, error } = await supabase
    .from('user_hub_subscriptions')
    .select('hub_id')
    .eq('user_id', user.id);
  if (error) {
    logger.error('[hubs] getSubscribedHubIds', error);
    throw error;
  }
  const ids = (data || []).map((r) => String(r.hub_id));
  if (!realmId || ids.length === 0) return ids;
  const { data: hubs } = await supabase.from('hubs').select('id').in('id', ids).eq('realm_id', realmId);
  return (hubs || []).map((h) => String(h.id));
}

/** Get subscribed hubs with id, name, slug for sidebar display. When realmId is set, only hubs in that realm are returned. */
export async function getSubscribedHubs(realmId?: string | null): Promise<HubRef[]> {
  const ids = await getSubscribedHubIds();
  if (ids.length === 0) return [];

  let query = supabase
    .from('hubs')
    .select('id, name, slug')
    .in('id', ids);
  if (realmId) {
    query = query.eq('realm_id', realmId);
  }
  const { data, error } = await query;
  if (error) {
    logger.error('[hubs] getSubscribedHubs', error);
    throw error;
  }
  return (data || []).map((h) => ({ id: String(h.id), name: h.name, slug: h.slug }));
}

/** Batch set subscriptions (for onboarding): replace with given hub IDs */
export async function setHubSubscriptions(hubIds: string[]): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) throw new Error('Not authenticated');

  const { error: delError } = await supabase
    .from('user_hub_subscriptions')
    .delete()
    .eq('user_id', user.id);
  if (delError) {
    logger.error('[hubs] setHubSubscriptions delete', delError);
    throw delError;
  }
  if (hubIds.length === 0) return;

  const rows = hubIds.map((hub_id) => ({ user_id: user.id, hub_id }));
  const { error: insError } = await supabase.from('user_hub_subscriptions').insert(rows);
  if (insError) {
    logger.error('[hubs] setHubSubscriptions insert', insError);
    throw insError;
  }
}

/** Get hub by slug with details (for hub page). Pass realmId to scope to a realm. */
export async function getHubBySlug(slug: string, realmId?: string | null): Promise<HubWithDetails | null> {
  const { data, error } = await supabase.rpc('get_hub_details', {
    p_slug: slug,
    p_id: null,
    p_realm_id: realmId ?? null,
  });
  if (error) {
    logger.error('[hubs] getHubBySlug', error);
    throw error;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return mapHubDetailsRow(row);
}

/** Get hub by id with details (for popover). Pass realmId to scope to a realm. */
export async function getHubById(id: string, realmId?: string | null): Promise<HubWithDetails | null> {
  const { data, error } = await supabase.rpc('get_hub_details', {
    p_slug: null,
    p_id: id,
    p_realm_id: realmId ?? null,
  });
  if (error) {
    logger.error('[hubs] getHubById', error);
    throw error;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return mapHubDetailsRow(row);
}

function mapHubDetailsRow(row: Record<string, unknown>): HubWithDetails {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: row.description != null ? String(row.description) : null,
    image_url: row.image_url != null ? String(row.image_url) : null,
    banner_url: row.banner_url != null ? String(row.banner_url) : null,
    subscribers_count: Number(row.subscribers_count) || 0,
  };
}

export const hubsQueryOptions = {
  staleTime: DEFAULT_STALE_TIME,
  gcTime: DEFAULT_GC_TIME,
} as const;

/** Query keys (prefixes) to invalidate after toggle hub subscription (for useHubSubscription and OnboardingPage) */
export const HUB_SUBSCRIPTION_INVALIDATE_KEYS: readonly unknown[][] = [
  queryKeys.subscribedHubIdsPrefix(),
  queryKeys.hubGroupsWithHubsPrefix(),
  queryKeys.articlesPrefix(),
  queryKeys.postsPrefix(),
  queryKeys.subscribedHubsPrefix(),
  ['hub-by-id'],
  ['hub-by-slug'],
];
