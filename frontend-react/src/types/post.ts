// Types for the Community Posts system

export interface PostAuthor {
  id: string;
  nickname: string;
  username: string;
  tag: string | null;
  avatar_url: string | null;
  role: string;
}

/** Blog summary on a post (blog owns the post). owner_id used to show Edit/Delete only to blog owner. */
export interface PostBlog {
  id: string;
  name: string;
  slug: string;
  avatar_url: string | null;
  /** Present when blog is selected with owner_id (e.g. in post list); used for permission checks on card. */
  owner_id?: string;
}

export interface Post {
  id: string;
  author_id: string;
  author: PostAuthor;
  /** Blog this post belongs to */
  blog_id: string;
  blog?: PostBlog;
  content: string;
  title: string | null;
  image_url: string | null;
  tags: string[];
  likes_count: number;
  dislikes_count: number;
  comments_count: number;
  views: number;
  is_pinned: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
  /** Set when content/title/image/tags were edited */
  edited_at?: string | null;
  user_reaction?: string | null;
  /** Per-code reaction counts (e.g. { like: 5, fire: 2 }) */
  reaction_counts?: Record<string, number>;
  /** Hubs (from blog) — optional for display */
  hubs?: { id: string; name: string; slug: string }[];
  /** Realm this post belongs to (IT, Science, Life) */
  realm_id?: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  author: PostAuthor;
  content: string;
  parent_id: string | null;
  likes_count: number;
  dislikes_count: number;
  created_at: string;
  updated_at: string;
  /** Set when content was edited */
  edited_at?: string | null;
  user_reaction?: string | null;
  /** Per-code reaction counts (e.g. { heart: 1, fire: 2 }) from post_comments.reaction_counts */
  reaction_counts?: Record<string, number>;
  replies?: PostComment[];
}

export interface PostsResponse {
  posts: Post[];
  total: number;
}

export interface CreatePostInput {
  blog_id: string;
  content: string;
  title?: string;
  image_url?: string;
  tags?: string[];
}

export interface UpdatePostInput {
  content?: string;
  title?: string;
  image_url?: string | null;
  tags?: string[];
}

export type PostSortOption = 'newest' | 'popular' | 'discussed';

export interface PostsQueryParams {
  search?: string;
  tags?: string[];
  sort?: PostSortOption;
  page?: number;
  limit?: number;
  /** Scope to this realm (required for realm-scoped feed). */
  realmId?: string | null;
  /** Filter by blog (single blog feed) */
  blogId?: string;
  /** Filter by multiple blogs (e.g. feed from subscribed blogs) */
  blogIds?: string[];
  /** Filter by these hub IDs (subscribed hubs for "my feed"); resolved to blogIds in API when realmId set. */
  hubIds?: string[];
}
