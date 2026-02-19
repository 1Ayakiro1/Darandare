/**
 * Posts API using Supabase REST API
 * Short-form content for the Community section
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type {
  Post,
  PostComment,
  PostsResponse,
  PostsQueryParams,
  CreatePostInput,
  UpdatePostInput,
} from '@/types/post';

// Re-export types for convenience
export type { PostSortOption, PostsQueryParams } from '@/types/post';

// --- Helpers ---

function transformPost(raw: unknown): Post {
  const r = raw as Record<string, unknown>;
  const authorRaw = r.author as Record<string, unknown> | null;

  return {
    id: String(r.id),
    author_id: String(r.author_id),
    author: authorRaw
      ? {
          id: String(authorRaw.id),
          nickname: String(authorRaw.nickname || ''),
          username: String(authorRaw.username || ''),
          tag: (authorRaw.tag as string) || null,
          avatar_url: (authorRaw.avatar_url as string) || null,
          role: String(authorRaw.role || 'user'),
        }
      : { id: String(r.author_id), nickname: '', username: '', tag: null, avatar_url: null, role: 'user' },
    content: String(r.content || ''),
    title: (r.title as string) || null,
    image_url: (r.image_url as string) || null,
    tags: (r.tags as string[]) || [],
    likes_count: Number(r.likes_count) || 0,
    dislikes_count: Number(r.dislikes_count) || 0,
    comments_count: Number(r.comments_count) || 0,
    views: Number(r.views) || 0,
    is_pinned: Boolean(r.is_pinned),
    published_at: String(r.published_at || r.created_at),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at || r.created_at),
    user_reaction: (r.user_reaction as string) || null,
    reaction_counts:
      typeof r.reaction_counts === 'object' && r.reaction_counts !== null
        ? (r.reaction_counts as Record<string, number>)
        : undefined,
    hubs: Array.isArray(r.hubs)
      ? (r.hubs as { id?: string; name?: string; slug?: string }[]).map((h) => ({
          id: String(h?.id ?? ''),
          name: String(h?.name ?? ''),
          slug: String(h?.slug ?? ''),
        }))
      : undefined,
  };
}

function transformPostComment(raw: unknown): PostComment {
  const r = raw as Record<string, unknown>;
  const authorRaw = r.author as Record<string, unknown> | null;

  return {
    id: String(r.id),
    post_id: String(r.post_id),
    author_id: String(r.author_id),
    author: authorRaw
      ? {
          id: String(authorRaw.id),
          nickname: String(authorRaw.nickname || ''),
          username: String(authorRaw.username || ''),
          tag: (authorRaw.tag as string) || null,
          avatar_url: (authorRaw.avatar_url as string) || null,
          role: String(authorRaw.role || 'user'),
        }
      : { id: String(r.author_id), nickname: '', username: '', tag: null, avatar_url: null, role: 'user' },
    content: String(r.content || ''),
    parent_id: (r.parent_id as string) || null,
    likes_count: Number(r.likes_count) || 0,
    dislikes_count: Number(r.dislikes_count) || 0,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at || r.created_at),
    user_reaction: (r.user_reaction as string) || null,
  };
}

// --- Posts CRUD ---

/**
 * Fetch paginated posts with filters
 */
export async function getPosts(params: PostsQueryParams = {}): Promise<PostsResponse> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;

    const { data, error } = await supabase.rpc('search_posts', {
      p_search: params.search || null,
      p_tags: params.tags?.length ? params.tags : null,
      p_sort: params.sort || 'newest',
      p_skip: skip,
      p_take: limit,
      p_user_id: user?.id || null,
      p_hub_ids: params.hubIds?.length ? params.hubIds : null,
    });

    if (error) {
      logger.error('[posts] Error fetching posts:', error);
      throw error;
    }

    const rows = (data as unknown[]) || [];
    const total = rows.length > 0 ? Number((rows[0] as Record<string, unknown>).total_count) : 0;

    return {
      posts: rows.map(transformPost),
      total,
    };
  } catch (err) {
    logger.error('[posts] getPosts failed:', err);
    throw err;
  }
}

/**
 * Fetch a single post by ID
 */
export async function getPost(postId: string): Promise<Post> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('posts')
      .select(
        `
        *,
        author:profiles!posts_author_id_fkey (
          id, nickname, username, tag, avatar_url, role
        )
      `
      )
      .eq('id', postId)
      .single();

    if (error) {
      logger.error('[posts] Error fetching post:', error);
      throw error;
    }

    const post = transformPost(data);

    // Fetch user reaction if authenticated
    if (user) {
      const { data: reaction } = await supabase
        .from('post_reactions')
        .select('reaction')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .maybeSingle();

      post.user_reaction = (reaction?.reaction as 'like' | 'dislike') || null;
    }

    return post;
  } catch (err) {
    logger.error('[posts] getPost failed:', err);
    throw err;
  }
}

/**
 * Create a new post
 */
export async function createPost(input: CreatePostInput): Promise<Post> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('posts')
      .insert({
        author_id: user.id,
        content: input.content,
        title: input.title || null,
        image_url: input.image_url || null,
        tags: input.tags || [],
      })
      .select(
        `
        *,
        author:profiles!posts_author_id_fkey (
          id, nickname, username, tag, avatar_url, role
        )
      `
      )
      .single();

    if (error) {
      logger.error('[posts] Error creating post:', error);
      throw error;
    }

    return transformPost(data);
  } catch (err) {
    logger.error('[posts] createPost failed:', err);
    throw err;
  }
}

/**
 * Update a post
 */
export async function updatePost(postId: string, input: UpdatePostInput): Promise<Post> {
  try {
    const { data, error } = await supabase
      .from('posts')
      .update({
        ...(input.content !== undefined && { content: input.content }),
        ...(input.title !== undefined && { title: input.title }),
        ...(input.image_url !== undefined && { image_url: input.image_url }),
        ...(input.tags !== undefined && { tags: input.tags }),
      })
      .eq('id', postId)
      .select(
        `
        *,
        author:profiles!posts_author_id_fkey (
          id, nickname, username, tag, avatar_url, role
        )
      `
      )
      .single();

    if (error) {
      logger.error('[posts] Error updating post:', error);
      throw error;
    }

    return transformPost(data);
  } catch (err) {
    logger.error('[posts] updatePost failed:', err);
    throw err;
  }
}

/**
 * Delete a post
 */
export async function deletePost(postId: string): Promise<void> {
  try {
    const { error } = await supabase.from('posts').delete().eq('id', postId);

    if (error) {
      logger.error('[posts] Error deleting post:', error);
      throw error;
    }
  } catch (err) {
    logger.error('[posts] deletePost failed:', err);
    throw err;
  }
}

// --- Post Reactions ---

/**
 * Toggle a reaction on a post by code (e.g. 'like', 'fire', 'heart').
 * Returns updated reaction_counts, user_reaction, likes_count, dislikes_count.
 */
export async function reactToPost(
  postId: string,
  reactionCode: string
): Promise<{
  reaction_counts: Record<string, number>;
  user_reaction: string | null;
  likes_count: number;
  dislikes_count: number;
}> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase.rpc('toggle_post_reaction', {
      p_post_id: postId,
      p_user_id: user.id,
      p_reaction: reactionCode,
    });

    if (error) {
      logger.error('[posts] Error reacting to post:', error);
      throw error;
    }

    const result = data as {
      reaction_counts?: Record<string, number>;
      user_reaction?: string | null;
      likes_count?: number;
      dislikes_count?: number;
    };
    return {
      reaction_counts: result?.reaction_counts ?? {},
      user_reaction: result?.user_reaction ?? null,
      likes_count: result?.likes_count ?? 0,
      dislikes_count: result?.dislikes_count ?? 0,
    };
  } catch (err) {
    logger.error('[posts] reactToPost failed:', err);
    throw err;
  }
}

// --- Post Comments ---

/**
 * Fetch comments for a post
 */
export async function getPostComments(postId: string): Promise<PostComment[]> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('post_comments')
      .select(
        `
        *,
        author:profiles!post_comments_author_id_fkey (
          id, nickname, username, tag, avatar_url, role
        )
      `
      )
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (error) {
      logger.error('[posts] Error fetching post comments:', error);
      throw error;
    }

    const comments = (data || []).map(transformPostComment);

    // Batch-fetch user reactions (avoid N+1)
    if (user && comments.length > 0) {
      const commentIds = comments.map((c) => c.id);
      const { data: reactions } = await supabase
        .from('post_comment_reactions')
        .select('comment_id, reaction')
        .in('comment_id', commentIds)
        .eq('user_id', user.id);

      if (reactions) {
        const reactionMap = new Map(reactions.map((r) => [r.comment_id, r.reaction]));
        comments.forEach((c) => {
          c.user_reaction = (reactionMap.get(c.id) as 'like' | 'dislike') || null;
        });
      }
    }

    return comments;
  } catch (err) {
    logger.error('[posts] getPostComments failed:', err);
    throw err;
  }
}

/**
 * Create a comment on a post
 */
export async function createPostComment(
  postId: string,
  content: string,
  parentId?: string
): Promise<PostComment> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        author_id: user.id,
        content,
        parent_id: parentId || null,
      })
      .select(
        `
        *,
        author:profiles!post_comments_author_id_fkey (
          id, nickname, username, tag, avatar_url, role
        )
      `
      )
      .single();

    if (error) {
      logger.error('[posts] Error creating post comment:', error);
      throw error;
    }

    return transformPostComment(data);
  } catch (err) {
    logger.error('[posts] createPostComment failed:', err);
    throw err;
  }
}

/**
 * Delete a post comment
 */
export async function deletePostComment(commentId: string): Promise<void> {
  try {
    const { error } = await supabase.from('post_comments').delete().eq('id', commentId);

    if (error) {
      logger.error('[posts] Error deleting post comment:', error);
      throw error;
    }
  } catch (err) {
    logger.error('[posts] deletePostComment failed:', err);
    throw err;
  }
}
