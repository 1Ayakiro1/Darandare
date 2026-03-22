/**
 * Posts API using Supabase REST API
 * Short-form content for the Community section (blog-owned posts)
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import {
  POST_CONTENT_MAX_LENGTH,
  POST_TITLE_MAX_LENGTH,
  POST_COMMENT_MAX_LENGTH,
} from '@/lib/blog-constants';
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

/** Transform raw RPC/API row to Post; exported for For You feed payload parsing */
export function transformPost(raw: unknown): Post {
  const r = raw as Record<string, unknown>;
  const authorRaw = r.author as Record<string, unknown> | null;
  const blogRaw = r.blog as Record<string, unknown> | null;

  return {
    id: String(r.id),
    author_id: String(r.author_id),
    blog_id: String(r.blog_id ?? ''),
    blog: blogRaw
      ? {
          id: String(blogRaw.id ?? ''),
          name: String(blogRaw.name ?? ''),
          slug: String(blogRaw.slug ?? ''),
          avatar_url: (blogRaw.avatar_url as string) || null,
          owner_id: blogRaw.owner_id != null ? String(blogRaw.owner_id) : undefined,
        }
      : undefined,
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
    edited_at: (r.edited_at as string) || null,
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
    realm_id: r.realm_id != null ? String(r.realm_id) : undefined,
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
    edited_at: (r.edited_at as string) || null,
    user_reaction: (r.user_reaction as string) || null,
    reaction_counts:
      typeof r.reaction_counts === 'object' && r.reaction_counts !== null
        ? (r.reaction_counts as Record<string, number>)
        : undefined,
  };
}

// --- Posts CRUD ---

const postSelectWithBlog = `
  *,
  blog:blogs!posts_blog_id_fkey(id, name, slug, avatar_url, owner_id),
  author:profiles!posts_author_id_fkey (
    id, nickname, username, tag, avatar_url, role
  )
`;

/**
 * Fetch paginated posts with filters. When blogId is set, uses direct query (blog feed).
 * When hubIds is set (and optionally realmId), resolves hubIds to blogIds via getBlogIdsByHubIds.
 * When realmId is set, only posts in that realm are returned.
 */
export async function getPosts(params: PostsQueryParams = {}): Promise<PostsResponse> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;

    let blogFilter: string[] | undefined = params.blogId
      ? [params.blogId]
      : params.blogIds?.length
        ? params.blogIds
        : undefined;

    if (!blogFilter?.length && params.hubIds?.length) {
      const { getBlogIdsByHubIds } = await import('@/api/blogs');
      blogFilter = await getBlogIdsByHubIds(params.hubIds, params.realmId ?? undefined);
    }
    if (blogFilter?.length === 0 && (params.blogIds?.length || params.hubIds?.length)) {
      return { posts: [], total: 0 };
    }

    const sort = params.sort ?? 'newest';
    let query = supabase
      .from('posts')
      .select(postSelectWithBlog, { count: 'exact' })
      .range(skip, skip + limit - 1);

    if (params.realmId) {
      query = query.eq('realm_id', params.realmId);
    }
    if (sort === 'popular') {
      query.order('likes_count', { ascending: false }).order('created_at', { ascending: false });
    } else if (sort === 'discussed') {
      query.order('comments_count', { ascending: false }).order('created_at', { ascending: false });
    } else {
      query.order('created_at', { ascending: false });
    }

    if (blogFilter?.length === 1) {
      query = query.eq('blog_id', blogFilter[0]);
    } else if (blogFilter && blogFilter.length > 1) {
      query = query.in('blog_id', blogFilter);
    }

    const { data: rows, error, count } = await query;

    if (error) {
      logger.error('[posts] Error fetching posts:', error);
      throw error;
    }

    const list = (rows || []).map(transformPost);

    // Batch-fetch current user's reaction for all posts so "my reaction" persists after reload
    if (user && list.length > 0) {
      const postIds = list.map((p) => p.id);
      const { data: reactions } = await supabase
        .from('post_reactions')
        .select('post_id, reaction')
        .in('post_id', postIds)
        .eq('user_id', user.id);
      if (reactions?.length) {
        const reactionByPost = new Map(reactions.map((r) => [r.post_id, r.reaction as string]));
        list.forEach((p) => {
          p.user_reaction = reactionByPost.get(p.id) ?? null;
        });
      }
    }

    return { posts: list, total: count ?? 0 };
  } catch (err) {
    logger.error('[posts] getPosts failed:', err);
    throw err;
  }
}

/**
 * Fetch posts by author (for profile tab). Optional realm scope.
 */
export async function getPostsByAuthor(
  authorId: string,
  options?: { realmId?: string | null; limit?: number; offset?: number }
): Promise<PostsResponse> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const limit = options?.limit ?? 50;
    const offset = options?.offset ?? 0;
    let query = supabase
      .from('posts')
      .select(postSelectWithBlog, { count: 'exact' })
      .eq('author_id', authorId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (options?.realmId) query = query.eq('realm_id', options.realmId);
    const { data: rows, error, count } = await query;
    if (error) {
      logger.error('[posts] getPostsByAuthor failed:', error);
      throw error;
    }
    const list = (rows || []).map(transformPost);

    if (user && list.length > 0) {
      const postIds = list.map((p) => p.id);
      const { data: reactions } = await supabase
        .from('post_reactions')
        .select('post_id, reaction')
        .in('post_id', postIds)
        .eq('user_id', user.id);
      if (reactions?.length) {
        const reactionByPost = new Map(reactions.map((r) => [r.post_id, r.reaction as string]));
        list.forEach((p) => {
          p.user_reaction = reactionByPost.get(p.id) ?? null;
        });
      }
    }

    return { posts: list, total: count ?? 0 };
  } catch (err) {
    logger.error('[posts] getPostsByAuthor failed:', err);
    throw err;
  }
}

/**
 * Fetch a single post by ID.
 * @param options.realmId - Optional, for cache key only; we do not filter by realm so deep links work.
 */
export async function getPost(
  postId: string,
  options?: { realmId?: string | null }
): Promise<Post> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let query = supabase
      .from('posts')
      .select(postSelectWithBlog)
      .eq('id', postId);

    // options.realmId is for cache key only; we do not filter by realm_id so deep links work.
    const { data, error } = await query.maybeSingle();

    if (error) {
      logger.error('[posts] Error fetching post:', error);
      throw error;
    }
    if (data == null) {
      const notFound = new Error('Post not found');
      (notFound as Error & { code?: string }).code = 'PGRST116';
      throw notFound;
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
 * Create a new post in a blog. Caller must be blog owner or editor.
 */
export async function createPost(input: CreatePostInput): Promise<Post> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    if (!input.blog_id) throw new Error('Blog is required');
    if (input.content.length > POST_CONTENT_MAX_LENGTH) {
      throw new Error(`Content must not exceed ${POST_CONTENT_MAX_LENGTH} characters`);
    }
    if (input.title != null && input.title.length > POST_TITLE_MAX_LENGTH) {
      throw new Error(`Title must not exceed ${POST_TITLE_MAX_LENGTH} characters`);
    }

    const { isBlogOwner } = await import('@/api/blogs');
    const canPublish = await isBlogOwner(input.blog_id);
    if (!canPublish) throw new Error('Only the blog owner can create posts');

    const { data: blogRow } = await supabase
      .from('blogs')
      .select('realm_id')
      .eq('id', input.blog_id)
      .single();
    const realm_id = (blogRow as { realm_id?: string } | null)?.realm_id;
    if (!realm_id) throw new Error('Blog not found or has no realm');

    const { data, error } = await supabase
      .from('posts')
      .insert({
        author_id: user.id,
        blog_id: input.blog_id,
        realm_id,
        content: input.content,
        title: input.title || null,
        image_url: input.image_url || null,
        tags: input.tags || [],
      })
      .select(
        `
        *,
        blog:blogs!posts_blog_id_fkey(id, name, slug, avatar_url),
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
 * Update a post. Caller must be blog owner or editor.
 */
export async function updatePost(postId: string, input: UpdatePostInput): Promise<Post> {
  try {
    const { data: postRow } = await supabase.from('posts').select('blog_id').eq('id', postId).single();
    if (!postRow) throw new Error('Post not found');
    const { isBlogOwnerOrEditor } = await import('@/api/blogs');
    const canEdit = await isBlogOwnerOrEditor((postRow as { blog_id: string }).blog_id);
    if (!canEdit) throw new Error('Only the blog owner, editor, or moderators/admins can edit posts');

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
        blog:blogs!posts_blog_id_fkey(id, name, slug, avatar_url),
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
 * Delete a post. Caller must be blog owner or editor.
 */
export async function deletePost(postId: string): Promise<void> {
  try {
    const { data: postRow } = await supabase.from('posts').select('blog_id').eq('id', postId).single();
    if (!postRow) throw new Error('Post not found');
    const { isBlogOwnerOrEditor } = await import('@/api/blogs');
    const canDelete = await isBlogOwnerOrEditor((postRow as { blog_id: string }).blog_id);
    if (!canDelete) throw new Error('Only the blog owner, editor, or moderators/admins can delete posts');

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

/**
 * Toggle a reaction on a post comment by code (e.g. 'heart', 'fire').
 * Returns updated reaction_counts, user_reaction, likes_count, dislikes_count.
 */
export async function reactToPostComment(
  commentId: string,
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

    const { data, error } = await supabase.rpc('toggle_post_comment_reaction', {
      p_comment_id: commentId,
      p_user_id: user.id,
      p_reaction: reactionCode,
    });

    if (error) {
      logger.error('[posts] Error reacting to post comment:', error);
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
    logger.error('[posts] reactToPostComment failed:', err);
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
 * Create a comment on a post. Banned users in the post's blog cannot comment.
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
    if (content.length > POST_COMMENT_MAX_LENGTH) {
      throw new Error(`Comment must not exceed ${POST_COMMENT_MAX_LENGTH} characters`);
    }

    const { data: postRow } = await supabase.from('posts').select('blog_id').eq('id', postId).single();
    if (!postRow) throw new Error('Post not found');
    const { isUserBannedInBlog } = await import('@/api/blogs');
    const banned = await isUserBannedInBlog((postRow as { blog_id: string }).blog_id, user.id);
    if (banned) throw new Error('You cannot comment in this blog');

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
 * Update a post comment. Caller must be comment author or blog owner/editor. DB trigger sets edited_at.
 */
export async function updatePostComment(commentId: string, content: string): Promise<PostComment> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    if (content.length > POST_COMMENT_MAX_LENGTH) {
      throw new Error(`Comment must not exceed ${POST_COMMENT_MAX_LENGTH} characters`);
    }

    const { data: commentRow } = await supabase
      .from('post_comments')
      .select('id, post_id, author_id')
      .eq('id', commentId)
      .single();
    if (!commentRow) throw new Error('Comment not found');

    const authorId = (commentRow as { author_id: string }).author_id;
    const postId = (commentRow as { post_id: string }).post_id;
    const { data: postRow } = await supabase.from('posts').select('blog_id').eq('id', postId).single();
    const blogId = postRow ? (postRow as { blog_id: string }).blog_id : null;
    const isAuthor = authorId === user.id;
    let isOwnerOrEditor = false;
    if (blogId) {
      const { isBlogOwnerOrEditor } = await import('@/api/blogs');
      isOwnerOrEditor = await isBlogOwnerOrEditor(blogId);
    }
    if (!isAuthor && !isOwnerOrEditor) throw new Error('Only the author or blog owner/editors can edit this comment');

    const { data, error } = await supabase
      .from('post_comments')
      .update({ content })
      .eq('id', commentId)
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
      logger.error('[posts] Error updating post comment:', error);
      throw error;
    }
    return transformPostComment(data);
  } catch (err) {
    logger.error('[posts] updatePostComment failed:', err);
    throw err;
  }
}

/**
 * Delete a post comment. Caller must be comment author or blog owner/editor.
 */
export async function deletePostComment(commentId: string): Promise<void> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: commentRow } = await supabase
      .from('post_comments')
      .select('id, post_id, author_id')
      .eq('id', commentId)
      .single();
    if (!commentRow) throw new Error('Comment not found');

    const authorId = (commentRow as { author_id: string }).author_id;
    const postId = (commentRow as { post_id: string }).post_id;
    const isAuthor = authorId === user.id;

    if (!isAuthor) {
      const { data: postRow } = await supabase.from('posts').select('blog_id').eq('id', postId).single();
      const blogId = postRow ? (postRow as { blog_id: string }).blog_id : null;
      if (blogId) {
        const { isBlogOwnerOrEditor } = await import('@/api/blogs');
        const canDelete = await isBlogOwnerOrEditor(blogId);
        if (!canDelete) throw new Error('Only the author or blog owner/editors can delete this comment');
      } else {
        throw new Error('Only the author or blog owner/editors can delete this comment');
      }
    }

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
