// Types for Blogs (Telegram-style)

export interface Blog {
  id: string
  owner_id: string
  name: string
  slug: string
  description: string | null
  avatar_url: string | null
  banner_url: string | null
  created_at: string
  updated_at: string
  /** Realm this blog belongs to (IT, Science, Life) */
  realm_id?: string
  /** Subscriber count (optional, from API) */
  subscribers_count?: number
  /** Hubs the blog is linked to */
  hubs?: { id: string; name: string; slug: string }[]
  /** Owner profile (optional) */
  owner?: { id: string; username: string; nickname: string; avatar_url: string | null }
  /** Privacy and visibility settings */
  hide_users?: boolean
  hide_administration?: boolean
  allow_comments?: boolean
  allow_subscriptions?: boolean
  is_private?: boolean
  require_approval_to_join?: boolean
  show_subscribers_count?: boolean
  show_members_list?: boolean
}

export interface CreateBlogInput {
  name: string
  slug: string
  avatar_url: string
  banner_url?: string | null
  /** Realm to create the blog in (required). */
  realm_id: string
}

export interface UpdateBlogInput {
  name?: string
  slug?: string
  description?: string | null
  avatar_url?: string | null
  banner_url?: string | null
  hubIds?: string[]
  /** Privacy and visibility settings */
  hide_users?: boolean
  hide_administration?: boolean
  allow_comments?: boolean
  allow_subscriptions?: boolean
  is_private?: boolean
  require_approval_to_join?: boolean
  show_subscribers_count?: boolean
  show_members_list?: boolean
}

export interface BlogsQueryParams {
  search?: string
  hubIds?: string[]
  sort?: 'subscribers' | 'newest' | 'activity'
  page?: number
  limit?: number
  /** Scope to this realm (required for realm-scoped catalog). */
  realmId?: string | null
}

/** Editor of a blog (can publish/edit/delete posts) */
export interface BlogEditor {
  blog_id: string
  user_id: string
  added_by: string
  created_at: string
  role: 'admin' | 'editor'
  user?: { id: string; username: string; nickname: string; avatar_url: string | null }
}

/** Ban record: user cannot subscribe or comment in blog */
export interface BlogBan {
  blog_id: string
  user_id: string
  banned_by: string
  reason: string | null
  expires_at: string | null
  created_at: string
  user?: { id: string; username: string; nickname: string; avatar_url: string | null }
}
