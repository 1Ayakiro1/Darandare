// Types for the Community Discussions system

export type DiscussionType = 'discussion' | 'question' | 'poll';
export type DiscussionStatus = 'open' | 'closed' | 'resolved';

export interface DiscussionCategory {
  id: string;
  group_name: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  sort_order: number;
  created_at: string;
}

export interface DiscussionCategoryGroup {
  group_name: string;
  categories: DiscussionCategory[];
}

export interface DiscussionAuthor {
  id: string;
  nickname: string;
  username: string;
  tag: string | null;
  avatar_url: string | null;
  role: string;
}

export interface Discussion {
  id: string;
  author_id: string;
  author: DiscussionAuthor;
  title: string;
  content: string;
  tags: string[];
  type: DiscussionType;
  status: DiscussionStatus;
  accepted_reply_id: string | null;
  is_pinned: boolean;
  likes_count: number;
  dislikes_count: number;
  replies_count: number;
  views: number;
  last_reply_at: string | null;
  published_at: string;
  created_at: string;
  updated_at: string;
  category_id: string | null;
  user_reaction?: string | null;
  reaction_counts?: Record<string, number>;
  poll?: Poll | null;
  /** Realm UUID (IT / Science / Life); set when search returns realm_id */
  realmId?: string | null;
}

export interface DiscussionReply {
  id: string;
  discussion_id: string;
  author_id: string;
  author: DiscussionAuthor;
  content: string;
  parent_id: string | null;
  is_accepted: boolean;
  likes_count: number;
  dislikes_count: number;
  created_at: string;
  updated_at: string;
  user_reaction?: string | null;
  reaction_counts?: Record<string, number>;
  replies?: DiscussionReply[];
}

export interface Poll {
  id: string;
  discussion_id: string;
  multiple_choice: boolean;
  expires_at: string | null;
  created_at: string;
  options: PollOption[];
  total_votes: number;
  user_voted: boolean;
}

export interface PollOption {
  id: string;
  text: string;
  votes_count: number;
  position: number;
  voted?: boolean;
}

export interface DiscussionsResponse {
  discussions: Discussion[];
  total: number;
}

export interface CreateDiscussionInput {
  title: string;
  content: string;
  tags?: string[];
  type?: DiscussionType;
  category_id?: string;
   /** Realm UUID discussion belongs to (IT / Science / Life). Required on create. */
  realmId?: string;
  // For polls
  poll_options?: string[];
  poll_multiple_choice?: boolean;
  poll_expires_at?: string;
}

export interface UpdateDiscussionInput {
  title?: string;
  content?: string;
  tags?: string[];
  status?: DiscussionStatus;
}

export interface CreateReplyInput {
  content: string;
  parent_id?: string;
}

export type DiscussionSortOption = 'newest' | 'active' | 'popular' | 'unanswered';

export interface DiscussionsQueryParams {
  search?: string;
  tags?: string[];
  type?: DiscussionType;
  status?: DiscussionStatus;
  sort?: DiscussionSortOption;
  category_id?: string;
  /** Filter by discussion category id (channel). */
  categoryId?: string;
  page?: number;
  limit?: number;
  /** Realm UUID; when set, scope to this realm. */
  realmId?: string | null;
  /** When true, search across all realms (ignores realmId). */
  searchAllRealms?: boolean;
}
