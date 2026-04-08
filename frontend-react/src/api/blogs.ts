/**
 * Blogs API (Telegram-style): CRUD, subscriptions
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import {
  BLOG_NAME_MAX_LENGTH,
  BLOG_DESCRIPTION_MAX_LENGTH,
  BLOG_SLUG_MAX_LENGTH,
  MAX_BLOG_HUBS,
} from '@/lib/blog-constants';
import { isValidMediaUrl } from '@/lib/r2-url-helper';
import type { Blog, CreateBlogInput, UpdateBlogInput, BlogsQueryParams, BlogEditor, BlogBan } from '@/types/blog';

/** Escape string for safe use in PostgreSQL LIKE/ILIKE (%, _, \ become literal). */
function escapeForLike(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

function transformBlog(raw: unknown): Blog {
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
    realm_id: r.realm_id != null ? String(r.realm_id) : undefined,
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
            nickname: String((r.owner as Record<string, unknown>).username ?? ''),
            avatar_url: ((r.owner as Record<string, unknown>).avatar_url as string) || null,
          }
        : undefined,
    // Privacy and visibility settings
    hide_users: r.hide_users != null ? Boolean(r.hide_users) : undefined,
    hide_administration: r.hide_administration != null ? Boolean(r.hide_administration) : undefined,
    allow_comments: r.allow_comments != null ? Boolean(r.allow_comments) : undefined,
    allow_subscriptions: r.allow_subscriptions != null ? Boolean(r.allow_subscriptions) : undefined,
    is_private: r.is_private != null ? Boolean(r.is_private) : undefined,
    require_approval_to_join: r.require_approval_to_join != null ? Boolean(r.require_approval_to_join) : undefined,
    show_subscribers_count: r.show_subscribers_count != null ? Boolean(r.show_subscribers_count) : undefined,
    show_members_list: r.show_members_list != null ? Boolean(r.show_members_list) : undefined,
  };
}

/**
 * Create a blog (name, slug, avatar_url required)
 */
export async function createBlog(input: CreateBlogInput): Promise<Blog> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  if (!input.name?.trim()) throw new Error('Blog name is required');
  if (input.name.length > BLOG_NAME_MAX_LENGTH) {
    throw new Error(`Blog name must not exceed ${BLOG_NAME_MAX_LENGTH} characters`);
  }
  if (!input.slug?.trim()) throw new Error('Blog slug is required');
  if (input.slug.length > BLOG_SLUG_MAX_LENGTH) {
    throw new Error(`Blog slug must not exceed ${BLOG_SLUG_MAX_LENGTH} characters`);
  }
  if (!input.realm_id) throw new Error('Realm is required to create a blog');
  if (!input.avatar_url?.trim()) throw new Error('Blog avatar is required');
  if (!isValidMediaUrl(input.avatar_url)) {
    throw new Error('Blog avatar URL must be a full URL or a path starting with blogs/, channels/, or avatars/');
  }
  if (input.banner_url != null && input.banner_url !== '' && !isValidMediaUrl(input.banner_url)) {
    throw new Error('Blog banner URL must be a full URL or a path starting with blogs/, blog-banners/, or channels/');
  }

  const { data, error } = await supabase
    .from('blogs')
    .insert({
      owner_id: user.id,
      realm_id: input.realm_id,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase().replace(/\s+/g, '-'),
      avatar_url: input.avatar_url || null,
      banner_url: input.banner_url ?? null,
    })
    .select(
      `
      *,
      owner:profiles!owner_id (id, username, nickname, avatar_url)
    `
    )
    .single();

  if (error) {
    logger.error('[blogs] createBlog', error);
    throw error;
  }
  return transformBlog(data);
}

/**
 * Core blog creation without media. Used for two-phase create flow where avatar/banner
 * are uploaded after the blog row exists. Keeps name/slug/realm validations consistent
 * with createBlog but does not require avatar_url/banner_url.
 */
export async function createBlogWithoutMedia(params: {
  name: string;
  slug: string;
  realm_id: string;
}): Promise<Blog> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const name = params.name?.trim();
  const slug = params.slug?.trim();

  if (!name) throw new Error('Blog name is required');
  if (name.length > BLOG_NAME_MAX_LENGTH) {
    throw new Error(`Blog name must not exceed ${BLOG_NAME_MAX_LENGTH} characters`);
  }
  if (!slug) throw new Error('Blog slug is required');
  if (slug.length > BLOG_SLUG_MAX_LENGTH) {
    throw new Error(`Blog slug must not exceed ${BLOG_SLUG_MAX_LENGTH} characters`);
  }
  if (!params.realm_id) throw new Error('Realm is required to create a blog');

  const { data, error } = await supabase
    .from('blogs')
    .insert({
      owner_id: user.id,
      realm_id: params.realm_id,
      name,
      slug: slug.toLowerCase().replace(/\s+/g, '-'),
      avatar_url: null,
      banner_url: null,
    })
    .select(
      `
      *,
      owner:profiles!owner_id (id, username, nickname, avatar_url)
    `,
    )
    .single();

  if (error) {
    logger.error('[blogs] createBlogWithoutMedia', error);
    throw error;
  }
  return transformBlog(data);
}

/**
 * Check if a blog slug is available within an optional realm.
 * Uses the same normalization as createBlog (lowercase + dash for spaces).
 */
export async function isBlogSlugAvailable(slug: string, realmId?: string | null): Promise<boolean> {
  const normalized = slug.trim().toLowerCase().replace(/\s+/g, '-');
  if (!normalized) return false;

  let query = supabase
    .from('blogs')
    .select('id', { count: 'exact', head: true })
    .eq('slug', normalized);
  if (realmId) query = query.eq('realm_id', realmId);

  const { error, count } = await query;
  if (error) {
    logger.error('[blogs] isBlogSlugAvailable', error);
    // On error, be safe and treat as unavailable so user cannot rely on a possibly-colliding slug.
    return false;
  }
  return (count ?? 0) === 0;
}

/**
 * Update blog (description, banner, hubs, name, slug, avatar)
 */
export async function updateBlog(blogId: string, input: UpdateBlogInput): Promise<Blog> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  if (input.name != null) {
    if (!input.name.trim()) throw new Error('Blog name cannot be empty');
    if (input.name.length > BLOG_NAME_MAX_LENGTH) {
      throw new Error(`Blog name must not exceed ${BLOG_NAME_MAX_LENGTH} characters`);
    }
  }
  if (input.slug != null) {
    if (!input.slug.trim()) throw new Error('Blog slug cannot be empty');
    if (input.slug.length > BLOG_SLUG_MAX_LENGTH) {
      throw new Error(`Blog slug must not exceed ${BLOG_SLUG_MAX_LENGTH} characters`);
    }
  }
  if (input.description != null && input.description.length > BLOG_DESCRIPTION_MAX_LENGTH) {
    throw new Error(`Description must not exceed ${BLOG_DESCRIPTION_MAX_LENGTH} characters`);
  }
  if (input.hubIds != null && input.hubIds.length > MAX_BLOG_HUBS) {
    throw new Error(`At most ${MAX_BLOG_HUBS} hubs per blog`);
  }
  if (input.avatar_url !== undefined && input.avatar_url != null && input.avatar_url !== '' && !isValidMediaUrl(input.avatar_url)) {
    throw new Error('Blog avatar URL must be a full URL or a path starting with blogs/, channels/, or avatars/');
  }
  if (input.banner_url !== undefined && input.banner_url != null && input.banner_url !== '' && !isValidMediaUrl(input.banner_url)) {
    throw new Error('Blog banner URL must be a full URL or a path starting with blogs/, blog-banners/, or channels/');
  }

  const updatePayload: Record<string, unknown> = {};
  if (input.name !== undefined) updatePayload.name = input.name.trim();
  if (input.slug !== undefined) updatePayload.slug = input.slug.trim().toLowerCase().replace(/\s+/g, '-');
  if (input.description !== undefined) updatePayload.description = input.description || null;
  if (input.avatar_url !== undefined) updatePayload.avatar_url = input.avatar_url;
  if (input.banner_url !== undefined) updatePayload.banner_url = input.banner_url;
  
  // Privacy and visibility settings
  if (input.hide_users !== undefined) updatePayload.hide_users = input.hide_users;
  if (input.hide_administration !== undefined) updatePayload.hide_administration = input.hide_administration;
  if (input.allow_comments !== undefined) updatePayload.allow_comments = input.allow_comments;
  if (input.allow_subscriptions !== undefined) updatePayload.allow_subscriptions = input.allow_subscriptions;
  if (input.is_private !== undefined) updatePayload.is_private = input.is_private;
  if (input.require_approval_to_join !== undefined) updatePayload.require_approval_to_join = input.require_approval_to_join;
  if (input.show_subscribers_count !== undefined) updatePayload.show_subscribers_count = input.show_subscribers_count;
  if (input.show_members_list !== undefined) updatePayload.show_members_list = input.show_members_list;
  
  updatePayload.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('blogs')
    .update(updatePayload)
    .eq('id', blogId)
    .eq('owner_id', user.id)
    .select(
      `
      *,
      owner:profiles!owner_id (id, username, nickname, avatar_url)
    `
    )
    .single();

  if (error) {
    logger.error('[blogs] updateBlog', error);
    throw error;
  }
  if (!data) throw new Error('Blog not found or access denied');

  if (input.hubIds !== undefined) {
    if (input.hubIds.length > 0) {
      const blogRealmId = (data as { realm_id?: string | null }).realm_id ?? null;
      if (blogRealmId) {
        const { data: hubs } = await supabase.from('hubs').select('id, realm_id').in('id', input.hubIds);
        const found = hubs ?? [];
        if (found.length !== input.hubIds.length) {
          throw new Error('One or more hubs not found');
        }
        const wrongRealm = found.find((h) => (h as { realm_id: string }).realm_id !== blogRealmId);
        if (wrongRealm) {
          throw new Error('All hubs must belong to the same realm as the blog');
        }
      }
    }
    await supabase.from('blog_hubs').delete().eq('blog_id', blogId);
    if (input.hubIds.length > 0) {
      const { error: hubsError } = await supabase.from('blog_hubs').insert(
        input.hubIds.map((hub_id) => ({ blog_id: blogId, hub_id }))
      );
      if (hubsError) {
        logger.error('[blogs] updateBlog hubs', hubsError);
        throw hubsError;
      }
    }
  }

  const withHubs = await getBlogById(blogId);
  return withHubs;
}

/**
 * Delete a blog. Only the owner can delete. RLS and DB cascades apply.
 */
export async function deleteBlog(blogId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.from('blogs').delete().eq('id', blogId).eq('owner_id', user.id);

  if (error) {
    logger.error('[blogs] deleteBlog', error);
    throw error;
  }
}

/**
 * Get blog by slug (public). With per-realm slug uniqueness (UNIQUE(realm_id, slug)), realmId should be
 * provided to resolve the correct blog; otherwise multiple rows may match and the query can fail or return arbitrary one.
 */
export async function getBlogBySlug(slug: string, options?: { realmId?: string | null }): Promise<Blog | null> {
  let query = supabase
    .from('blogs')
    .select(
      `
      *,
      owner:profiles!owner_id (id, username, nickname, avatar_url)
    `
    )
    .eq('slug', slug);
  if (options?.realmId) query = query.eq('realm_id', options.realmId);
  const { data, error } = await query.maybeSingle();

  if (error) {
    logger.error('[blogs] getBlogBySlug', error);
    throw error;
  }
  if (!data) return null;

  const blog = transformBlog(data);

  const { data: hubs } = await supabase
    .from('blog_hubs')
    .select('hub_id, hubs(id, name, slug)')
    .eq('blog_id', blog.id);
  if (hubs?.length) {
    blog.hubs = hubs
      .filter((r) => (r as { hubs: unknown }).hubs)
      .map((r) => {
        const h = ((r as { hubs: unknown }).hubs as unknown) as { id: string; name: string; slug: string };
        return { id: h.id, name: h.name, slug: h.slug };
      });
  }

  return blog;
}

/**
 * Get blog by id (for internal use / after update)
 */
export async function getBlogById(id: string): Promise<Blog> {
  const { data, error } = await supabase
    .from('blogs')
    .select(
      `
      *,
      owner:profiles!owner_id (id, username, nickname, avatar_url)
    `
    )
    .eq('id', id)
    .single();

  if (error || !data) {
    logger.error('[blogs] getBlogById', error);
    throw new Error('Blog not found');
  }

  const blog = transformBlog(data);
  const { data: hubRows } = await supabase
    .from('blog_hubs')
    .select('hub_id, hubs(id, name, slug)')
    .eq('blog_id', id);
  if (hubRows?.length) {
    blog.hubs = hubRows
      .filter((r) => (r as { hubs: unknown }).hubs)
      .map((r) => {
        const h = ((r as { hubs: unknown }).hubs as unknown) as { id: string; name: string; slug: string };
        return { id: h.id, name: h.name, slug: h.slug };
      });
  }
  return blog;
}

/**
 * List blogs (for catalog). Supports search, hubIds filter, sort, pagination. When realmId is set, only blogs in that realm are returned.
 */
export async function getBlogs(params: BlogsQueryParams = {}): Promise<{ blogs: Blog[]; total: number }> {
  const limit = params.limit ?? 50;
  const page = params.page ?? 1;
  const skip = (page - 1) * limit;

  let blogIdsFilter: string[] | undefined;
  if (params.hubIds?.length) {
    const { data: hubRows } = await supabase
      .from('blog_hubs')
      .select('blog_id')
      .in('hub_id', params.hubIds);
    const ids = [...new Set((hubRows || []).map((r) => r.blog_id))];
    if (ids.length === 0) return { blogs: [], total: 0 };
    blogIdsFilter = ids;
  }

  let query = supabase
    .from('blogs')
    .select(
      `
      *,
      owner:profiles!owner_id (id, username, nickname, avatar_url)
    `,
      { count: 'exact' }
    )
    .range(skip, skip + limit - 1);

  if (params.realmId) {
    query = query.eq('realm_id', params.realmId);
  }
  if (blogIdsFilter?.length) {
    query = query.in('id', blogIdsFilter);
  }

  const search = params.search?.trim();
  if (search) {
    const escaped = escapeForLike(search);
    query = query.or(`name.ilike.%${escaped}%,description.ilike.%${escaped}%`);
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
    logger.error('[blogs] getBlogs', error);
    throw error;
  }

  const blogs = (rows || []).map(transformBlog);
  return { blogs, total: count ?? 0 };
}

/**
 * Return blog IDs that have at least one of the given hub IDs and belong to realmId (when set). For feed recommendations.
 */
export async function getBlogIdsByHubIds(hubIds: string[], realmId?: string | null): Promise<string[]> {
  if (!hubIds.length) return [];
  const { data: hubRows } = await supabase.from('blog_hubs').select('blog_id').in('hub_id', hubIds);
  const candidateIds = [...new Set((hubRows || []).map((r) => r.blog_id))];
  if (candidateIds.length === 0) return [];
  if (!realmId) return candidateIds;
  const { data: blogs } = await supabase
    .from('blogs')
    .select('id')
    .in('id', candidateIds)
    .eq('realm_id', realmId);
  return (blogs || []).map((r) => r.id);
}

/**
 * Get blogs the current user is subscribed to (optionally scoped by realm).
 * Tries RPC get_my_subscribed_blogs first; on 404/PGRST202 falls back to two-step (blog_subscriptions + blogs).
 */
export async function getSubscribedBlogs(realmId?: string | null): Promise<Blog[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const rpcResult = await supabase.rpc('get_my_subscribed_blogs', {
    p_realm_id: realmId ?? null,
  });

  if (!rpcResult.error) {
    const rows = rpcResult.data;
    if (Array.isArray(rows) && rows.length > 0) {
      return rows.map((r: unknown) => transformBlog(r));
    }
    return [];
  }

  if (rpcResult.error.code === 'PGRST202') {
    return getSubscribedBlogsTwoStep(realmId);
  }

  logger.warn('[blogs] get_my_subscribed_blogs RPC failed', rpcResult.error);
  return [];
}

async function getSubscribedBlogsTwoStep(realmId?: string | null): Promise<Blog[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: subs, error } = await supabase
    .from('blog_subscriptions')
    .select('blog_id')
    .eq('user_id', user.id);

  if (error) {
    logger.warn('[blogs] blog_subscriptions read failed', error);
    return [];
  }
  if (!subs?.length) return [];

  const ids = subs.map((s) => s.blog_id);
  let query = supabase
    .from('blogs')
    .select('id, name, slug, avatar_url, owner_id, realm_id')
    .in('id', ids);
  if (realmId) {
    query = query.or(`realm_id.eq.${realmId},realm_id.is.null`);
  }
  const { data: blogs, error: blogsError } = await query;

  if (blogsError) {
    logger.warn('[blogs] getSubscribedBlogs blogs fetch failed', blogsError);
    return [];
  }
  if (import.meta.env.DEV) {
    logger.debug('[blogs] getSubscribedBlogs two-step', {
      subsCount: subs.length,
      blogIds: ids,
      realmId: realmId ?? null,
      blogsReturned: blogs?.length ?? 0,
    });
  }
  if (!blogs?.length) return [];

  return blogs.map((c) => transformBlog(c));
}

/**
 * Blogs owned by the current user where they can publish posts.
 * Only the blog owner can publish. Editor access for publishing is not yet implemented.
 */
export async function getBlogsWhereUserCanPublish(realmId?: string | null): Promise<Blog[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  let query = supabase
    .from('blogs')
    .select(
      `
      *,
      owner:profiles!owner_id (id, username, nickname, avatar_url)
    `
    )
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false });
  if (realmId) query = query.eq('realm_id', realmId);
  const { data: rows, error } = await query;
  if (error) {
    logger.error('[blogs] getBlogsWhereUserCanPublish', error);
    throw error;
  }
  return (rows || []).map(transformBlog);
}

/**
 * Check if the current user is the owner of the blog.
 * Used to gate publishing (create/edit/delete posts).
 * Editor access for publishing is not yet implemented.
 */
export async function isBlogOwner(blogId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: blog } = await supabase
    .from('blogs')
    .select('owner_id')
    .eq('id', blogId)
    .single();
  return !!blog && (blog as { owner_id: string }).owner_id === user.id;
}

/**
 * Subscribe to a blog. Fails if user is banned in the blog or if it's private.
 */
export async function subscribeToBlog(blogId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog, error: blogError } = await supabase.from('blogs').select('is_private, require_approval_to_join, allow_subscriptions').eq('id', blogId).single();
  
  if (blogError) {
    logger.error('[blogs] subscribeToBlog fetch blog error:', blogError);
    throw new Error('Blog not found');
  }
  if (!blog) throw new Error('Blog not found');

  if (blog.allow_subscriptions === false) {
    throw new Error('Subscriptions are disabled for this blog');
  }

  const banned = await isUserBannedInBlog(blogId, user.id);
  if (banned) throw new Error('You cannot subscribe to this blog');

  if (blog.require_approval_to_join || blog.is_private) {
    // For now, if it requires approval or is private, we'll just throw an error
    // In the future, this should create a join request instead
    throw new Error('This blog requires approval to join');
  }

  const { error } = await supabase.from('blog_subscriptions').insert({
    user_id: user.id,
    blog_id: blogId,
  });

  if (error) {
    if (error.code === '23505') return; // Already subscribed
    logger.error('[blogs] subscribeToBlog error:', error);
    throw new Error('Failed to subscribe to blog: ' + error.message);
  }
}

/**
 * Unsubscribe from a blog
 */
export async function unsubscribeFromBlog(blogId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('blog_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .eq('blog_id', blogId);

  if (error) {
    logger.error('[blogs] unsubscribeFromBlog error:', error);
    throw error;
  }
}

/**
 * Check if current user is subscribed to a blog
 */
export async function isSubscribedToBlog(blogId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data } = await supabase
    .from('blog_subscriptions')
    .select('blog_id')
    .eq('user_id', user.id)
    .eq('blog_id', blogId)
    .maybeSingle();

  return !!data;
}

/**
 * Check if user is banned in blog (active ban: no expires or expires_at > now)
 */
export async function isUserBannedInBlog(blogId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('blog_bans')
    .select('blog_id')
    .eq('blog_id', blogId)
    .eq('user_id', userId)
    .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
    .maybeSingle();
  return !!data;
}

/**
 * Get ban info for a user in a blog
 */
export async function getBlogBanInfo(blogId: string, userId: string): Promise<BlogBan | null> {
  const { data, error } = await supabase
    .from('blog_bans')
    .select('*')
    .eq('blog_id', blogId)
    .eq('user_id', userId)
    .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
    .maybeSingle();

  if (error) {
    logger.error('[blogs] getBlogBanInfo', error);
    return null;
  }
  
  return data as BlogBan | null;
}

/**
 * Check if current user is blog owner or editor (can publish/edit/delete posts)
 */
export async function isBlogOwnerOrEditor(blogId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: blog } = await supabase
    .from('blogs')
    .select('owner_id')
    .eq('id', blogId)
    .single();
  if (blog && (blog as { owner_id: string }).owner_id === user.id) return true;

  const { data: editor } = await supabase
    .from('blog_editors')
    .select('user_id')
    .eq('blog_id', blogId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (editor) return true;

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  const isAdminOrModerator = !!profile && ['admin', 'super_admin', 'moderator'].includes((profile as { role?: string }).role || '');
  return isAdminOrModerator;

}

/**
 * Get editors/admins of a blog (owner only) — reads from blog_users table
 */
export async function getBlogEditors(blogId: string): Promise<BlogEditor[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog } = await supabase.from('blogs').select('owner_id').eq('id', blogId).single();
  if (!blog || (blog as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the blog owner can list editors');
  }

  const { data, error } = await supabase
    .from('blog_users')
    .select(
      `
      blog_id, user_id, added_by, created_at, role,
      user:profiles!user_id (id, username, nickname, avatar_url)
    `
    )
    .eq('blog_id', blogId)
    .in('role', ['admin', 'editor'])
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('[blogs] getBlogEditors', error);
    throw error;
  }

  return (data || []).map((r) => {
    const row = r as Record<string, unknown>;
    const u = row.user as Record<string, unknown> | null;
    return {
      blog_id: String(row.blog_id),
      user_id: String(row.user_id),
      added_by: String(row.added_by),
      created_at: String(row.created_at),
      role: String(row.role) as 'admin' | 'editor',
      user: u
        ? {
            id: String(u.id),
            username: String(u.username ?? ''),
            nickname: String(u.username ?? ''),
            avatar_url: (u.avatar_url as string) || null,
          }
        : undefined,
    };
  });
}

/**
 * Add editor/admin to blog (owner only) — uses blog_users table
 */
export async function addBlogEditor(blogId: string, userId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog } = await supabase.from('blogs').select('owner_id').eq('id', blogId).single();
  if (!blog || (blog as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the blog owner can add editors');
  }
  if ((blog as { owner_id: string }).owner_id === userId) {
    throw new Error('Owner is already the blog owner');
  }

  const { error } = await supabase.from('blog_users').upsert(
    {
      blog_id: blogId,
      user_id: userId,
      role: 'admin',
      added_by: user.id,
    },
    { onConflict: 'blog_id,user_id' }
  );
  if (error) {
    if (error.code === '23505') return;
    logger.error('[blogs] addBlogEditor', error);
    throw error;
  }
}

/**
 * Update blog user role (owner or admin)
 */
export async function updateBlogUserRole(blogId: string, userId: string, role: string, permissions?: any): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog } = await supabase.from('blogs').select('owner_id').eq('id', blogId).single();
  const isOwner = blog && (blog as { owner_id: string }).owner_id === user.id;
  
  const { data: adminRow } = await supabase
    .from('blog_users')
    .select('role')
    .eq('blog_id', blogId)
    .eq('user_id', user.id)
    .in('role', ['admin', 'owner'])
    .maybeSingle();
    
  if (!isOwner && !adminRow) throw new Error('Only owner or admins can update user roles');
  
  if (blog && (blog as { owner_id: string }).owner_id === userId) {
    throw new Error('Cannot change the role of the blog owner');
  }

  // Update or insert into blog_users
  const { error } = await supabase.from('blog_users').upsert(
    {
      blog_id: blogId,
      user_id: userId,
      role: role,
      added_by: user.id,
      // If permissions column is added to blog_users table in the future, it can be saved here
      // permissions: permissions
    },
    { onConflict: 'blog_id,user_id' }
  );
  
  if (error) {
    logger.error('[blogs] updateBlogUserRole', error);
    throw error;
  }
}

/**
 * Remove editor/admin from blog (owner only) — uses blog_users table
 */
export async function removeBlogEditor(blogId: string, userId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog } = await supabase.from('blogs').select('owner_id').eq('id', blogId).single();
  if (!blog || (blog as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the blog owner can remove editors');
  }

  const { error } = await supabase
    .from('blog_users')
    .update({ role: 'member' })
    .eq('blog_id', blogId)
    .eq('user_id', userId)
    .in('role', ['admin', 'editor']);
  if (error) {
    logger.error('[blogs] removeBlogEditor', error);
    throw error;
  }
}

/**
 * Get banned users in blog (owner or admin) — uses blog_users table
 */
export async function getBlogBans(blogId: string): Promise<BlogBan[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog } = await supabase.from('blogs').select('owner_id').eq('id', blogId).single();
  const isOwner = blog && (blog as { owner_id: string }).owner_id === user.id;
  const { data: adminRow } = await supabase
    .from('blog_users')
    .select('role')
    .eq('blog_id', blogId)
    .eq('user_id', user.id)
    .in('role', ['admin', 'editor'])
    .maybeSingle();
  if (!isOwner && !adminRow) throw new Error('Only owner or admins can list bans');

  const { data, error } = await supabase
    .from('blog_bans')
    .select(
      `
      *,
      user:profiles!channel_bans_user_id_fkey(id, username, nickname, avatar_url)
    `
    )
    .eq('blog_id', blogId)
    .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('[blogs] getBlogBans', error);
    throw error;
  }

  return (data || []).map((r) => {
    const row = r as Record<string, unknown>;
    const u = row.user as Record<string, unknown> | null;
    const resolvedUserId = String(row.user_id || (u ? u.id : ''));
    return {
      id: String(row.id || `${row.blog_id}_${resolvedUserId}`),
      blog_id: String(row.blog_id),
      user_id: resolvedUserId,
      banned_by: String(row.banned_by),
      reason: (row.reason as string) || null,
      expires_at: (row.expires_at as string) || null,
      created_at: String(row.created_at),
      user: u
        ? {
            id: String(u.id),
            username: String(u.username ?? ''),
            nickname: String(u.username ?? ''),
            avatar_url: (u.avatar_url as string) || null,
          }
        : undefined,
    };
  });
}

/**
 * Ban user in blog (owner or admin) — uses blog_users table
 */
export async function banUserInBlog(blogId: string, userId: string, reason?: string, expiresAt?: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog } = await supabase.from('blogs').select('owner_id').eq('id', blogId).single();
  const isOwner = blog && (blog as { owner_id: string }).owner_id === user.id;
  const { data: adminRow } = await supabase
    .from('blog_users')
    .select('role')
    .eq('blog_id', blogId)
    .eq('user_id', user.id)
    .in('role', ['admin', 'editor'])
    .maybeSingle();
  if (!isOwner && !adminRow) throw new Error('Only owner or admins can ban users');
  if ((blog as { owner_id: string }).owner_id === userId) {
    throw new Error('Cannot ban the blog owner');
  }

  const { error } = await supabase.from('blog_bans').upsert(
    {
      blog_id: blogId,
      user_id: userId,
      banned_by: user.id,
      reason: reason || null,
      expires_at: expiresAt || null,
    },
    { onConflict: 'blog_id,user_id' }
  );
  if (error) {
    logger.error('[blogs] banUserInBlog', error);
    throw error;
  }

  // Also remove them from blog_users if they are there
  await supabase.from('blog_users').delete().eq('blog_id', blogId).eq('user_id', userId);
  
  // And remove their subscription so they are no longer in the blog
  await supabase.from('blog_subscriptions').delete().eq('blog_id', blogId).eq('user_id', userId);
}

/**
 * Unban user in blog (owner only)
 */
export async function unbanUserInBlog(blogId: string, userId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: blog } = await supabase.from('blogs').select('owner_id').eq('id', blogId).single();
  if (!blog || (blog as { owner_id: string }).owner_id !== user.id) {
    throw new Error('Only the blog owner can unban users');
  }

  const { error } = await supabase.from('blog_bans').delete().eq('blog_id', blogId).eq('user_id', userId);
  if (error) {
    logger.error('[blogs] unbanUserInBlog', error);
    throw error;
  }
}

/**
 * Get blog subscribers (users who are subscribed to the blog)
 */
export async function getBlogSubscribers(blogId: string): Promise<Array<{
  id: string
  username: string
  avatar_url?: string | null
}>> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('blog_subscriptions')
    .select(`
      user_id,
      users (
        id,
        username,
        avatar_url
      )
    `)
    .eq('blog_id', blogId);

  if (error) {
    throw error;
  }

  return data?.map((sub: any) => ({
    id: sub.users.id,
    username: sub.users.username,
    avatar_url: sub.users.avatar_url,
  })) || [];
}

/**
 * Get all users for a blog (owner, admins, editors, members)
 */
export async function getBlogUsers(blogId: string): Promise<Array<{
  id: string
  username: string
  avatar_url?: string | null
  role?: string
}>> {
  // Get blog owner first
  const { data: blog, error: blogError } = await supabase
    .from('blogs')
    .select(`
      owner_id,
      owner:profiles!owner_id (id, username, avatar_url)
    `)
    .eq('id', blogId)
    .single();

  const finalBlog = blog;
  if (blogError) {
    logger.error('[blogs] getBlogOwner error:', blogError);
  }

  // Get blog users from blog_users table
  const { data, error } = await supabase
    .from('blog_users')
    .select(`
      role,
      user:profiles!user_id (id, username, avatar_url)
    `)
    .eq('blog_id', blogId)
    .order('created_at', { ascending: true });

  if (error) {
    logger.error('[blogs] getBlogUsers error:', error);
  }

  // Get active bans to filter out banned users
  const { data: bans } = await supabase
    .from('blog_bans')
    .select('user_id')
    .eq('blog_id', blogId)
    .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString());
    
  const bannedUserIds = new Set((bans || []).map(b => b.user_id));

  const users: Array<{
    id: string
    username: string
    avatar_url?: string | null
    role?: string
  }> = [];

  // Add owner if blog and owner exist
  if (finalBlog && finalBlog.owner && Array.isArray(finalBlog.owner) === false) {
    try {
      const owner = (finalBlog.owner as unknown) as { id: string; username: string; avatar_url: string | null };
      if (owner && owner.id && owner.username && !bannedUserIds.has(owner.id)) {
        users.push({
          id: owner.id,
          username: owner.username,
          avatar_url: owner.avatar_url,
          role: 'owner',
        });
      }
    } catch (error) {
      logger.warn('[blogs] Failed to process blog owner:', error);
    }
  }

  // Add other users from blog_users table
  const otherUsers = (data || [])
    .filter((row: any) => row.user) // Ensure profile exists
    .filter((row: any) => {
      // Exclude users that are already in the list (to prevent duplicates) and banned users
      const userId = row.user.id;
      return !users.some(u => u.id === userId) && !bannedUserIds.has(userId);
    })
    .map((row: any) => ({
      id: row.user.id,
      username: row.user.username,
      avatar_url: row.user.avatar_url,
      role: row.role,
    }));

  // Add subscribed users who might not be in blog_users yet
  const { data: subscribers, error: subError } = await supabase
    .from('blog_subscriptions')
    .select(`
      users:profiles!user_id (id, username, avatar_url)
    `)
    .eq('blog_id', blogId);

  const finalSubscribers = subscribers;
  if (subError) {
    logger.error('[blogs] getBlogUsers subError:', subError);
  }
    
  const subscriberUsers = (finalSubscribers || [])
    .filter((row: any) => row.users)
    .filter((row: any) => {
      const userId = row.users.id;
      return !users.some(u => u.id === userId) && !otherUsers.some(u => u.id === userId) && !bannedUserIds.has(userId);
    })
    .map((row: any) => ({
      id: row.users.id,
      username: row.users.username,
      avatar_url: row.users.avatar_url,
      role: 'member', // Default role for subscribers
    }));

  return [...users, ...otherUsers, ...subscriberUsers];
}

