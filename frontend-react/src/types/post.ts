// Types for the Community Posts system

export interface PostAuthor {
  id: string;
  nickname: string;
  username: string;
  tag: string | null;
  avatar_url: string | null;
  role: string;
}

export interface Post {
  id: string;
  author_id: string;
  author: PostAuthor;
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
  user_reaction?: string | null;
  /** Per-code reaction counts (e.g. { like: 5, fire: 2 }) */
  reaction_counts?: Record<string, number>;
  /** Hubs (topics) this post belongs to */
  hubs?: { id: string; name: string; slug: string }[];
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
  user_reaction?: string | null;
  replies?: PostComment[];
}

export interface PostsResponse {
  posts: Post[];
  total: number;
}

export interface CreatePostInput {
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
  /** Filter by these hub IDs (subscribed hubs for "my feed") */
  hubIds?: string[];
}
