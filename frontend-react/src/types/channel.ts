// Types for Channels (Telegram-style blogs)

export interface Channel {
  id: string
  owner_id: string
  name: string
  slug: string
  description: string | null
  avatar_url: string | null
  banner_url: string | null
  created_at: string
  updated_at: string
  /** Subscriber count (optional, from API) */
  subscribers_count?: number
  /** Hubs the channel is linked to */
  hubs?: { id: string; name: string; slug: string }[]
  /** Owner profile (optional) */
  owner?: { id: string; username: string; nickname: string; avatar_url: string | null }
}

export interface CreateChannelInput {
  name: string
  slug: string
  avatar_url: string
  banner_url?: string | null
}

export interface UpdateChannelInput {
  name?: string
  slug?: string
  description?: string | null
  avatar_url?: string | null
  banner_url?: string | null
  hubIds?: string[]
}

export interface ChannelsQueryParams {
  search?: string
  hubIds?: string[]
  sort?: 'subscribers' | 'newest' | 'activity'
  page?: number
  limit?: number
}

/** Editor of a channel (can publish/edit/delete posts) */
export interface ChannelEditor {
  channel_id: string
  user_id: string
  added_by: string
  created_at: string
  user?: { id: string; username: string; nickname: string; avatar_url: string | null }
}

/** Ban record: user cannot subscribe or comment in channel */
export interface ChannelBan {
  channel_id: string
  user_id: string
  banned_by: string
  reason: string | null
  expires_at: string | null
  created_at: string
  user?: { id: string; username: string; nickname: string; avatar_url: string | null }
}
