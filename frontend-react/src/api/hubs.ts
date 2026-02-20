/**
 * Hubs API: feed taxonomy (groups → hubs) and user subscriptions
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { DEFAULT_STALE_TIME, DEFAULT_GC_TIME, queryKeys } from '@/lib/queryConstants';
import type { HubGroup, HubWithSubscription, HubRef } from '@/types/hub';

/** Fetch hub groups with hubs and current user's subscription status */
export async function getHubGroupsWithHubs(): Promise<HubGroup[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: groups, error: groupsError } = await supabase
    .from('hub_groups')
    .select('id, name, slug, sort_order')
    .order('sort_order', { ascending: true });

  if (groupsError) {
    logger.error('[hubs] getHubGroupsWithHubs groups', groupsError);
    throw groupsError;
  }

  if (!groups?.length) {
    return [];
  }

  const { data: hubs, error: hubsError } = await supabase
    .from('hubs')
    .select('id, group_id, name, slug, description, sort_order')
    .order('sort_order', { ascending: true });

  if (hubsError) {
    logger.error('[hubs] getHubGroupsWithHubs hubs', hubsError);
    throw hubsError;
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

/** Get list of hub IDs the current user is subscribed to */
export async function getSubscribedHubIds(): Promise<string[]> {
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
  return (data || []).map((r) => String(r.hub_id));
}

/** Get subscribed hubs with id, name, slug for sidebar display */
export async function getSubscribedHubs(): Promise<HubRef[]> {
  const ids = await getSubscribedHubIds();
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('hubs')
    .select('id, name, slug')
    .in('id', ids);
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

/** Get hub by slug (for hub page) */
export async function getHubBySlug(slug: string): Promise<HubRef & { description?: string } | null> {
  const { data, error } = await supabase
    .from('hubs')
    .select('id, name, slug, description')
    .eq('slug', slug)
    .maybeSingle();
  if (error) {
    logger.error('[hubs] getHubBySlug', error);
    throw error;
  }
  if (!data) return null;
  return {
    id: String(data.id),
    name: data.name,
    slug: data.slug,
    description: data.description ?? undefined,
  };
}

export const hubsQueryOptions = {
  staleTime: DEFAULT_STALE_TIME,
  gcTime: DEFAULT_GC_TIME,
} as const;

/** Query keys to invalidate after toggle hub subscription (for useHubSubscription and OnboardingPage) */
export const HUB_SUBSCRIPTION_INVALIDATE_KEYS: readonly unknown[][] = [
  queryKeys.subscribedHubIds(),
  queryKeys.hubGroupsWithHubs(),
  queryKeys.articles(),
  queryKeys.posts(),
  queryKeys.subscribedHubs(),
];
