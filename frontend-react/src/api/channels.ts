/**
 * Channels API (Telegram-style blogs): CRUD, subscriptions
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import {
  CHANNEL_NAME_MAX_LENGTH,
  CHANNEL_DESCRIPTION_MAX_LENGTH,
  CHANNEL_SLUG_MAX_LENGTH,
  MAX_CHANNEL_HUBS,
} from '@/lib/channel-constants';
import type {
  Channel,
  CreateChannelInput,
  UpdateChannelInput,
  ChannelsQueryParams,
  ChannelEditor,
  ChannelBan,
} from '@/types/channel';

function transformChannel(raw: unknown): Channel {
  const r = raw as Record<string, unknown>;
  return {
    id: String(r.id),
    owner_id: String(r.owner_id),
    name: String(r.name ?? ''),
    slug: String(r.slug ?? ''),
    description: (r.description as string) || null,
    avatar_url: (r.avatar_url as string) || null,
    banner_url: (r.banner_url as string) || null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at ?? r.created_at),
    subscribers_count: r.subscribers_count != null ? Number(r.subscribers_count) : undefined,
    hubs: Array.isArray(r.hubs)
      ? (r.hubs as { id?: string; name?: string; slug?: string }[]).map((h) => ({
          id: String(h?.id ?? ''),
          name: String(h?.name ?? ''),
          slug: String(h?.slug ?? ''),
        }))
      : undefined,
    owner:
      r.owner && typeof r.owner === 'object'
        ? {
            id: String((r.owner as Record<string, unknown>).id),
            username: String((r.owner as Record<string, unknown>).username ?? ''),
            nickname: String((r.owner as Record<string, unknown>).nickname ?? ''),
            avatar_url: ((r.owner as Record<string, unknown>).avatar_url as string) || null,
          }
        : undefined,
  };
}

/**
 * Create a channel (name, slug, avatar_url required)
 */
export async function createChannel(input: CreateChannelInput): Promise<Channel> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  if (!input.name?.trim()) throw new Error('Channel name is required');
  if (input.name.length > CHANNEL_NAME_MAX_LENGTH) {
    throw new Error(`Channel name must not exceed ${CHANNEL_NAME_MAX_LENGTH} characters`);
  }
  if (!input.slug?.trim()) throw new Error('Channel slug is required');
  if (input.slug.length > CHANNEL_SLUG_MAX_LENGTH) {
    throw new Error(`Channel slug must not exceed ${CHANNEL_SLUG_MAX_LENGTH} characters`);
  }

  const { data, error } = await supabase
    .from('channels')
    .insert({
      owner_id: user.id,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase().replace(/\s+/g, '-'),
      avatar_url: input.avatar_url || null,
      banner_url: input.banner_url ?? null,
    })
    .select(
      `
      *,
      owner:profiles!channels_owner_id_fkey (id, username, nickname, avatar_url)
    `
    )
    .single();

  if (error) {
    logger.error('[channels] createChannel', error);
    throw error;
  }
  return transformChannel(data);
}

/**
 * Update channel (description, banner, hubs, name, slug, avatar)
 */
export async function updateChannel(channelId: string, input: UpdateChannelInput): Promise<Channel> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  if (input.name != null) {
    if (!input.name.trim()) throw new Error('Channel name cannot be empty');
    if (input.name.length > CHANNEL_NAME_MAX_LENGTH) {
      throw new Error(`Channel name must not exceed ${CHANNEL_NAME_MAX_LENGTH} characters`);
    }
  }
  if (input.slug != null) {
    if (!input.slug.trim()) throw new Error('Channel slug cannot be empty');
    if (input.slug.length > CHANNEL_SLUG_MAX_LENGTH) {
      throw new Error(`Channel slug must not exceed ${CHANNEL_SLUG_MAX_LENGTH} characters`);
    }
  }
  if (input.description != null && input.description.length > CHANNEL_DESCRIPTION_MAX_LENGTH) {
    throw new Error(`Description must not exceed ${CHANNEL_DESCRIPTION_MAX_LENGTH} characters`);
  }
  if (input.hubIds != null && input.hubIds.length > MAX_CHANNEL_HUBS) {
    throw new Error(`At most ${MAX_CHANNEL_HUBS} hubs per channel`);
  }

  const updatePayload: Record<string, unknown> = {};
  if (input.name !== undefined) updatePayload.name = input.name.trim();
  if (input.slug !== undefined) updatePayload.slug = input.slug.trim().toLowerCase().replace(/\s+/g, '-');
  if (input.description !== undefined) updatePayload.description = input.description || null;
  if (input.avatar_url !== undefined) updatePayload.avatar_url = input.avatar_url;
  if (input.banner_url !== undefined) updatePayload.banner_url = input.banner_url;
  updatePayload.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('channels')
    .update(updatePayload)
    .eq('id', channelId)
    .eq('owner_id', user.id)
    .select(
      `
      *,
      owner:profiles!channels_owner_id_fkey (id, username, nickname, avatar_url)
    `
    )
    .single();

  if (error) {
    logger.error('[channels] updateChannel', error);
    throw error;
  }
  if (!data) throw new Error('Channel not found or access denied');

  if (input.hubIds !== undefined) {
    await supabase.from('channel_hubs').delete().eq('channel_id', channelId);
    if (input.hubIds.length > 0) {
      const { error: hubsError } = await supabase.from('channel_hubs').insert(
        input.hubIds.map((hub_id) => ({ channel_id: channelId, hub_id }))
      );
      if (hubsError) {
        logger.error('[channels] updateChannel hubs', hubsError);
        throw hubsError;
      }
    }
  }

  const withHubs = await getChannelById(channelId);
  return withHubs;
}

/**
 * Get channel by slug (public)
 */
export async function getChannelBySlug(slug: string): Promise<Channel | null> {
  const { data, error } = await supabase
    .from('channels')
    .select(
      `
      *,
      owner:profiles!channels_owner_id_fkey (id, username, nickname, avatar_url)
    `
    )
    .eq('slug', slug)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    logger.error('[channels] getChannelBySlug', error);
    throw error;
  }

  const channel = transformChannel(data);

  const { data: hubs } = await supabase
    .from('channel_hubs')
    .select('hub_id, hubs(id, name, slug)')
    .eq('channel_id', channel.id);
  if (hubs?.length) {
    channel.hubs = hubs
      .filter((r) => (r as { hubs: unknown }).hubs)
      .map((r) => {
        const h = (r as { hubs: { id: string; name: string; slug: string } }).hubs;
        return { id: h.id, name: h.name, slug: h.slug };
      });
  }

  return channel;
}

/**
 * Get channel by id (for internal use / after update)
 */
export async function getChannelById(id: string): Promise<Channel> {
  const { data, error } = await supabase
    .from('channels')
    .select(
      `
      *,
      owner:profiles!channels_owner_id_fkey (id, username, nickname, avatar_url)
    `
    )
    .eq('id', id)
    .single();

  if (error || !data) {
    logger.error('[channels] getChannelById', error);
    throw new Error('Channel not found');
  }

  const channel = transformChannel(data);
  const { data: hubRows } = await supabase
    .from('channel_hubs')
    .select('hub_id, hubs(id, name, slug)')
    .eq('channel_id', id);
  if (hubRows?.length) {
    channel.hubs = hubRows
      .filter((r) => (r as { hubs: unknown }).hubs)
      .map((r) => {
        const h = (r as { hubs: { id: string; name: string; slug: string } }).hubs;
        return { id: h.id, name: h.name, slug: h.slug };
      });
  }
  return channel;
}

/**
 * List channels (for catalog). Supports search, hubIds filter, sort, pagination.
 */
export async function getChannels(params: ChannelsQueryParams = {}): Promise<{ channels: Channel[]; total: number }> {
  const limit = params.limit ?? 50;
  const page = params.page ?? 1;
  const skip = (page - 1) * limit;

  let channelIdsFilter: string[] | undefined;
  if (params.hubIds?.length) {
    const { data: hubRows } = await supabase
      .from('channel_hubs')
      .select('channel_id')
      .in('hub_id', params.hubIds);
    const ids = [...new Set((hubRows || []).map((r) => r.channel_id))];
    if (ids.length === 0) return { channels: [], total: 0 };
    channelIdsFilter = ids;
  }

  let query = supabase
    .from('channels')
    .select(
      `
      *,
      owner:profiles!channels_owner_id_fkey (id, username, nickname, avatar_url)
    `,
      { count: 'exact' }
    )
    .range(skip, skip + limit - 1);

  if (channelIdsFilter?.length) {
    query = query.in('id', channelIdsFilter);
  }

  const search = params.search?.trim();
  if (search) {
    query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
  }

  const sort = params.sort ?? 'newest';
  if (sort === 'subscribers') {
    query = query.order('subscribers_count', { ascending: false }).order('created_at', { ascending: false });
  } else if (sort === 'activity') {
    query = query.order('updated_at', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const { data: rows, error, count } = await query;

  if (error) {
    logger.error('[channels] getChannels', error);
    throw error;
  }

  const channels = (rows || []).map(transformChannel);
  return { channels, total: count ?? 0 };
}

/**
 * Return channel IDs that have at least one of the given hub IDs (for feed recommendations).
 */
export async function getChannelIdsByHubIds(hubIds: string[]): Promise<string[]> {
  if (!hubIds.length) return [];
  const { data } = await supabase.from('channel_hubs').select('channel_id').in('hub_id', hubIds);
  return [...new Set((data || []).map((r) => r.channel_id))];
}

/**
 * Get channels the current user is subscribed to (for second panel)
 */
export async function getSubscribedChannels(): Promise<Channel[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: subs, error } = await supabase
    .from('channel_subscriptions')
    .select('channel_id')
    .eq('user_id', user.id);

  if (error) {
    logger.warn('[channels] channel_subscriptions unavailable (table may not exist)', error);
    return [];
  }
  if (!subs?.length) return [];

  const ids = subs.map((s) => s.channel_id);
  const { data: channels, error: chError } = await supabase
    .from('channels')
    .select('id, name, slug, avatar_url, owner_id')
    .in('id', ids);

  if (chError || !channels?.length) return [];

  return channels.map((c) => transformChannel(c));
}

/**
 * Subscribe to a channel. Fails if user is banned in the channel.
 */
export async function subscribeToChannel(channelId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const banned = await isUserBannedInChannel(channelId, user.id);
  if (banned) throw new Error('You cannot subscribe to this channel');

  const { error } = await supabase.from('channel_subscriptions').insert({
    user_id: user.id,
    channel_id: channelId,
  });

  if (error) {
    if (error.code === '23505') return;
    logger.error('[channels] subscribeToChannel', error);
    throw error;
  }
}

/**
 * Unsubscribe from a channel
 */
export async function unsubscribeFromChannel(channelId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('channel_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .eq('channel_id', channelId);

  if (error) {
    logger.error('[channels] unsubscribeFromChannel', error);
    throw error;
  }
}

/**
 * Check if current user is subscribed to a channel
 */
export async function isSubscribedToChannel(channelId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data } = await supabase
    .from('channel_subscriptions')
    .select('channel_id')
    .eq('user_id', user.id)
    .eq('channel_id', channelId)
    .maybeSingle();

  return !!data;
}

/**
 * Check if user is banned in channel (active ban: no expires or expires_at > now)
 */
export async function isUserBannedInChannel(channelId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('channel_bans')
    .select('channel_id')
    .eq('channel_id', channelId)
    .eq('user_id', userId)
    .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
    .maybeSingle();
  return !!data;
}

/**
 * Check if current user is channel owner or editor (can publish/edit/delete posts)
 */
export async function isChannelOwnerOrEditor(channelId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: channel } = await supabase
    .from('channels')
    .select('owner_id')
    .eq('id', channelId)
    .single();
  if (channel && (channel as { owner_id: string }).owner_id === user.id) return true;

  const { data: editor } = await supabase
    .from('channel_editors')
    .select('user_id')
    .eq('channel_id', channelId)
    .eq('user_id', user.id)
    .maybeSingle();
  return !!editor;
}

/**
 * Get editors of a channel (owner only)
 */
export async function getChannelEditors(channelId: string): Promise<ChannelEditor[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: channel } = await supabase.from('channels').select('owner_id').eq('id', channelId).single();
  if (!channel || (channel as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the channel owner can list editors');
  }

  const { data, error } = await supabase
    .from('channel_editors')
    .select(
      `
      channel_id, user_id, added_by, created_at,
      user:profiles!channel_editors_user_id_fkey (id, username, nickname, avatar_url)
    `
    )
    .eq('channel_id', channelId)
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('[channels] getChannelEditors', error);
    throw error;
  }

  return (data || []).map((r) => {
    const row = r as Record<string, unknown>;
    const u = row.user as Record<string, unknown> | null;
    return {
      channel_id: String(row.channel_id),
      user_id: String(row.user_id),
      added_by: String(row.added_by),
      created_at: String(row.created_at),
      user: u
        ? {
            id: String(u.id),
            username: String(u.username ?? ''),
            nickname: String(u.nickname ?? ''),
            avatar_url: (u.avatar_url as string) || null,
          }
        : undefined,
    };
  });
}

/**
 * Add editor to channel (owner only)
 */
export async function addChannelEditor(channelId: string, userId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: channel } = await supabase.from('channels').select('owner_id').eq('id', channelId).single();
  if (!channel || (channel as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the channel owner can add editors');
  }
  if ((channel as { owner_id: string }).owner_id === userId) {
    throw new Error('Owner is already the channel owner');
  }

  const { error } = await supabase.from('channel_editors').insert({
    channel_id: channelId,
    user_id: userId,
    added_by: user.id,
  });
  if (error) {
    if (error.code === '23505') return;
    logger.error('[channels] addChannelEditor', error);
    throw error;
  }
}

/**
 * Remove editor from channel (owner only)
 */
export async function removeChannelEditor(channelId: string, userId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: channel } = await supabase.from('channels').select('owner_id').eq('id', channelId).single();
  if (!channel || (channel as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the channel owner can remove editors');
  }

  const { error } = await supabase
    .from('channel_editors')
    .delete()
    .eq('channel_id', channelId)
    .eq('user_id', userId);
  if (error) {
    logger.error('[channels] removeChannelEditor', error);
    throw error;
  }
}

/**
 * Get banned users in channel (owner or editor)
 */
export async function getChannelBans(channelId: string): Promise<ChannelBan[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: channel } = await supabase.from('channels').select('owner_id').eq('id', channelId).single();
  const isOwner = channel && (channel as { owner_id: string }).owner_id === user.id;
  const { data: editor } = await supabase
    .from('channel_editors')
    .select('user_id')
    .eq('channel_id', channelId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!isOwner && !editor) throw new Error('Only owner or editors can list bans');

  const { data, error } = await supabase
    .from('channel_bans')
    .select(
      `
      channel_id, user_id, banned_by, reason, expires_at, created_at,
      user:profiles!channel_bans_user_id_fkey (id, username, nickname, avatar_url)
    `
    )
    .eq('channel_id', channelId)
    .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('[channels] getChannelBans', error);
    throw error;
  }

  return (data || []).map((r) => {
    const row = r as Record<string, unknown>;
    const u = row.user as Record<string, unknown> | null;
    return {
      channel_id: String(row.channel_id),
      user_id: String(row.user_id),
      banned_by: String(row.banned_by),
      reason: (row.reason as string) || null,
      expires_at: (row.expires_at as string) || null,
      created_at: String(row.created_at),
      user: u
        ? {
            id: String(u.id),
            username: String(u.username ?? ''),
            nickname: String(u.nickname ?? ''),
            avatar_url: (u.avatar_url as string) || null,
          }
        : undefined,
    };
  });
}

/**
 * Ban user in channel (owner or editor). Banned user cannot subscribe or comment.
 */
export async function banUserInChannel(channelId: string, userId: string, reason?: string, expiresAt?: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: channel } = await supabase.from('channels').select('owner_id').eq('id', channelId).single();
  const isOwner = channel && (channel as { owner_id: string }).owner_id === user.id;
  const { data: editor } = await supabase
    .from('channel_editors')
    .select('user_id')
    .eq('channel_id', channelId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!isOwner && !editor) throw new Error('Only owner or editors can ban users');
  if ((channel as { owner_id: string }).owner_id === userId) {
    throw new Error('Cannot ban the channel owner');
  }

  const { error } = await supabase.from('channel_bans').upsert(
    {
      channel_id: channelId,
      user_id: userId,
      banned_by: user.id,
      reason: reason || null,
      expires_at: expiresAt || null,
    },
    { onConflict: 'channel_id,user_id' }
  );
  if (error) {
    logger.error('[channels] banUserInChannel', error);
    throw error;
  }
}

/**
 * Unban user in channel (owner only)
 */
export async function unbanUserInChannel(channelId: string, userId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: channel } = await supabase.from('channels').select('owner_id').eq('id', channelId).single();
  if (!channel || (channel as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the channel owner can unban users');
  }

  const { error } = await supabase.from('channel_bans').delete().eq('channel_id', channelId).eq('user_id', userId);
  if (error) {
    logger.error('[channels] unbanUserInChannel', error);
    throw error;
  }
}
