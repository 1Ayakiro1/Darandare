/**
 * Discussions API using Supabase REST API
 * Discussion threads, Q&A, and polls for the Community section
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type {
  Discussion,
  DiscussionReply,
  DiscussionsResponse,
  DiscussionsQueryParams,
  CreateDiscussionInput,
  UpdateDiscussionInput,
  CreateReplyInput,
  Poll,
  PollOption,
} from '@/types/discussion';

// Re-export types
export type { DiscussionSortOption, DiscussionsQueryParams } from '@/types/discussion';

// --- Helpers ---

/** Transform raw RPC/API row to Discussion; exported for For You feed payload parsing */
export function transformDiscussion(raw: unknown): Discussion {
  const r = raw as Record<string, unknown>;
  const authorRaw = r.author as Record<string, unknown> | null;

  return {
    id: String(r.id),
    author_id: String(r.author_id),
    author: authorRaw
      ? {
          id: String(authorRaw.id),
          username: String(authorRaw.username || ''),
          tag: (authorRaw.tag as string) || null,
          avatar_url: (authorRaw.avatar_url as string) || null,
          role: String(authorRaw.role || 'user'),
        }
      : { id: String(r.author_id), username: '', tag: null, avatar_url: null, role: 'user' },
    title: String(r.title || ''),
    content: String(r.content || ''),
    tags: (r.tags as string[]) || [],
    type: (r.type as Discussion['type']) || 'discussion',
    status: (r.status as Discussion['status']) || 'open',
    accepted_reply_id: (r.accepted_reply_id as string) || null,
    category_id: (r.category_id as string) || null,
    is_pinned: Boolean(r.is_pinned),
    likes_count: Number(r.likes_count) || 0,
    dislikes_count: Number(r.dislikes_count) || 0,
    replies_count: Number(r.replies_count) || 0,
    views: Number(r.views) || 0,
    last_reply_at: (r.last_reply_at as string) || null,
    published_at: String(r.published_at || r.created_at),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at || r.created_at),
    user_reaction: (r.user_reaction as string) || null,
    reaction_counts:
      typeof r.reaction_counts === 'object' && r.reaction_counts !== null
        ? (r.reaction_counts as Record<string, number>)
        : undefined,
    poll: null,
    realmId: (r.realm_id as string) || undefined,
  };
}

function transformReply(raw: unknown): DiscussionReply {
  const r = raw as Record<string, unknown>;
  const authorRaw = r.author as Record<string, unknown> | null;

  return {
    id: String(r.id),
    discussion_id: String(r.discussion_id),
    author_id: String(r.author_id),
    author: authorRaw
      ? {
          id: String(authorRaw.id),
          username: String(authorRaw.username || ''),
          tag: (authorRaw.tag as string) || null,
          avatar_url: (authorRaw.avatar_url as string) || null,
          role: String(authorRaw.role || 'user'),
        }
      : { id: String(r.author_id), username: '', tag: null, avatar_url: null, role: 'user' },
    content: String(r.content || ''),
    parent_id: (r.parent_id as string) || null,
    is_accepted: Boolean(r.is_accepted),
    likes_count: Number(r.likes_count) || 0,
    dislikes_count: Number(r.dislikes_count) || 0,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at || r.created_at),
    user_reaction: (r.user_reaction as string) || null,
    reaction_counts:
      typeof r.reaction_counts === 'object' && r.reaction_counts !== null
        ? (r.reaction_counts as Record<string, number>)
        : undefined,
  };
}

// --- Discussions CRUD ---

/**
 * Fetch paginated discussions with filters
 */
export async function getDiscussions(
  params: DiscussionsQueryParams = {}
): Promise<DiscussionsResponse> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;

    const searchAllRealms = Boolean(params.searchAllRealms);
    const { data, error } = await supabase.rpc('search_discussions', {
      p_search: params.search || null,
      p_tags: params.tags?.length ? params.tags : null,
      p_type: params.type || null,
      p_status: params.status || null,
      p_sort: params.sort || 'newest',
      p_skip: skip,
      p_take: limit,
      p_user_id: user?.id || null,
      p_realm_id: params.realmId ?? null,
      p_all_realms: searchAllRealms,
      p_category_id: params.categoryId ?? null,
    });

    if (error) {
      logger.error('[discussions] Error fetching discussions:', error);
      throw error;
    }

    const rows = (data as unknown[]) || [];
    const total = rows.length > 0 ? Number((rows[0] as Record<string, unknown>).total_count) : 0;

    return {
      discussions: rows.map(transformDiscussion),
      total,
    };
  } catch (err) {
    logger.error('[discussions] getDiscussions failed:', err);
    throw err;
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Fetch discussions by author (for profile tab). Optional realm scope.
 * authorId must be a Supabase UUID (profiles.id). If a numeric id is passed, uses current session user id.
 */
export async function getDiscussionsByAuthor(
  authorId: string,
  options?: { realmId?: string | null; limit?: number; offset?: number }
): Promise<DiscussionsResponse> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const limit = options?.limit ?? 50;
    const offset = options?.offset ?? 0;
    const effectiveAuthorId = UUID_REGEX.test(authorId) ? authorId : user?.id ?? authorId;
    if (!effectiveAuthorId) {
      return { discussions: [], total: 0 };
    }

    let query = supabase
      .from('discussions')
      .select(
        `
        *,
        author:profiles!discussions_author_id_fkey (
          id, username, tag, avatar_url, role
        )
      `,
        { count: 'exact' }
      )
      .eq('author_id', effectiveAuthorId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (options?.realmId) query = query.eq('realm_id', options.realmId);
    const { data: rows, error, count } = await query;
    if (error) {
      logger.error('[discussions] getDiscussionsByAuthor failed:', error);
      throw error;
    }

    const list = (rows || []).map(transformDiscussion);

    // Batch-fetch current user's reaction for all discussions
    if (user && list.length > 0) {
      const discussionIds = list.map((d) => d.id);
      const { data: reactions } = await supabase
        .from('discussion_reactions')
        .select('discussion_id, reaction')
        .in('discussion_id', discussionIds)
        .eq('user_id', user.id);
      if (reactions?.length) {
        const reactionByDiscussion = new Map(reactions.map((r) => [r.discussion_id, r.reaction as string]));
        list.forEach((d) => {
          d.user_reaction = reactionByDiscussion.get(d.id) ?? null;
        });
      }
    }

    return { discussions: list, total: count ?? 0 };
  } catch (err) {
    logger.error('[discussions] getDiscussionsByAuthor failed:', err);
    throw err;
  }
}

/**
 * Fetch a single discussion with its poll (if any)
 */
export async function getDiscussion(
  discussionId: string,
  options?: { realmId?: string | null }
): Promise<Discussion> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let query = supabase
      .from('discussions')
      .select(
        `
        *,
        author:profiles!discussions_author_id_fkey (
          id, username, tag, avatar_url, role
        )
      `
      )
      .eq('id', discussionId);

    if (options?.realmId) {
      query = query.eq('realm_id', options.realmId);
    }

    const { data, error } = await query.single();

    if (error) {
      logger.error('[discussions] Error fetching discussion:', error);
      throw error;
    }

    const discussion = transformDiscussion(data);

    // Fetch user reaction if authenticated (from discussion_reactions)
    if (user) {
      const { data: reactionData } = await supabase
        .from('discussion_reactions')
        .select('reaction')
        .eq('discussion_id', discussionId)
        .eq('user_id', user.id)
        .maybeSingle();

      discussion.user_reaction = (reactionData?.reaction as string) || null;
    }

    // Fetch poll if type is 'poll'
    if (discussion.type === 'poll') {
      discussion.poll = await getDiscussionPoll(discussionId, user?.id);
    }

    // Increment views
    await supabase
      .from('discussions')
      .update({ views: (discussion.views || 0) + 1 })
      .eq('id', discussionId);

    return discussion;
  } catch (err) {
    logger.error('[discussions] getDiscussion failed:', err);
    throw err;
  }
}

/**
 * Fetch poll data for a discussion (exported for use when discussion is loaded from list cache)
 */
export async function getDiscussionPoll(
  discussionId: string,
  userId?: string
): Promise<Poll | null> {
  try {
    const { data: pollData, error } = await supabase
      .from('polls')
      .select('*')
      .eq('discussion_id', discussionId)
      .maybeSingle();

    if (error || !pollData) return null;

    // Fetch options
    const { data: optionsData } = await supabase
      .from('poll_options')
      .select('*')
      .eq('poll_id', pollData.id)
      .order('position', { ascending: true });

    const options: PollOption[] = (optionsData || []).map((o) => ({
      id: String(o.id),
      text: String(o.text),
      votes_count: Number(o.votes_count) || 0,
      position: Number(o.position) || 0,
      voted: false,
    }));

    // Check if current user voted
    let userVoted = false;
    if (userId) {
      const { data: votes } = await supabase
        .from('poll_votes')
        .select('option_id')
        .eq('poll_id', pollData.id)
        .eq('user_id', userId);

      if (votes && votes.length > 0) {
        userVoted = true;
        const votedOptionIds = new Set(votes.map((v) => v.option_id));
        options.forEach((o) => {
          o.voted = votedOptionIds.has(o.id);
        });
      }
    }

    const totalVotes = options.reduce((sum, o) => sum + o.votes_count, 0);

    return {
      id: String(pollData.id),
      discussion_id: discussionId,
      multiple_choice: Boolean(pollData.multiple_choice),
      expires_at: pollData.expires_at || null,
      created_at: String(pollData.created_at),
      options,
      total_votes: totalVotes,
      user_voted: userVoted,
    };
  } catch (err) {
    logger.error('[discussions] getDiscussionPoll failed:', err);
    return null;
  }
}

/**
 * Increment view count for a discussion (e.g. when opening from list cache without full refetch)
 */
export async function incrementDiscussionViews(discussionId: string): Promise<void> {
  try {
    await supabase.rpc('increment_discussion_views', { p_discussion_id: discussionId });
  } catch (err) {
    logger.error('[discussions] incrementDiscussionViews failed:', err);
  }
}

/**
 * Create a new discussion (optionally with poll)
 */
export async function createDiscussion(input: CreateDiscussionInput): Promise<Discussion> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    if (!input.realmId) {
      throw new Error('Missing realmId for discussion');
    }

    const type = input.type || 'discussion';

    // Create discussion
    const { data, error } = await supabase
      .from('discussions')
      .insert({
        author_id: user.id,
        title: input.title,
        content: input.content,
        tags: input.tags || [],
        type,
        realm_id: input.realmId,
        ...(input.category_id ? { category_id: input.category_id } : {}),
      })
      .select(
        `
        *,
        author:profiles!discussions_author_id_fkey (
          id, username, tag, avatar_url, role
        )
      `
      )
      .single();

    if (error) {
      logger.error('[discussions] Error creating discussion:', error);
      throw error;
    }

    const discussion = transformDiscussion(data);

    // Create poll if type is 'poll'
    if (type === 'poll' && input.poll_options?.length) {
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .insert({
          discussion_id: discussion.id,
          multiple_choice: input.poll_multiple_choice || false,
          expires_at: input.poll_expires_at || null,
        })
        .select()
        .single();

      if (pollError) {
        logger.error('[discussions] Error creating poll:', pollError);
      } else if (pollData) {
        // Create poll options
        const optionInserts = input.poll_options.map((text, idx) => ({
          poll_id: pollData.id,
          text,
          position: idx,
        }));

        const { error: optionsError } = await supabase
          .from('poll_options')
          .insert(optionInserts);

        if (optionsError) {
          logger.error('[discussions] Error creating poll options:', optionsError);
        }
      }
    }

    return discussion;
  } catch (err) {
    logger.error('[discussions] createDiscussion failed:', err);
    throw err;
  }
}

/**
 * Update a discussion
 */
export async function updateDiscussion(
  discussionId: string,
  input: UpdateDiscussionInput
): Promise<Discussion> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: discussionRow } = await supabase
      .from('discussions')
      .select('author_id')
      .eq('id', discussionId)
      .single();

    if (!discussionRow) throw new Error('Discussion not found');

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdminOrModerator = !!profile && ['admin', 'super_admin', 'moderator'].includes((profile as { role?: string }).role || '');

    if ((discussionRow as { author_id: string }).author_id !== user.id && !isAdminOrModerator) {
      throw new Error('Only the author or moderators/admins can update discussions');
    }

    const { data, error } = await supabase
      .from('discussions')
      .update({
        ...(input.title !== undefined && { title: input.title }),
        ...(input.content !== undefined && { content: input.content }),
        ...(input.tags !== undefined && { tags: input.tags }),
        ...(input.status !== undefined && { status: input.status }),
      })
      .eq('id', discussionId)
      .select(
        `
        *,
        author:profiles!discussions_author_id_fkey (
          id, username, tag, avatar_url, role
        )
      `
      )
      .single();

    if (error) {
      logger.error('[discussions] Error updating discussion:', error);
      throw error;
    }

    return transformDiscussion(data);
  } catch (err) {
    logger.error('[discussions] updateDiscussion failed:', err);
    throw err;
  }
}

/**
 * Delete a discussion
 */
export async function deleteDiscussion(discussionId: string): Promise<void> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: discussionRow } = await supabase
      .from('discussions')
      .select('author_id')
      .eq('id', discussionId)
      .single();

    if (!discussionRow) throw new Error('Discussion not found');

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdminOrModerator = !!profile && ['admin', 'super_admin', 'moderator'].includes((profile as { role?: string }).role || '');

    if ((discussionRow as { author_id: string }).author_id !== user.id && !isAdminOrModerator) {
      throw new Error('Only the author or moderators/admins can delete discussions');
    }

    const { error } = await supabase.from('discussions').delete().eq('id', discussionId);

    if (error) {
      logger.error('[discussions] Error deleting discussion:', error);
      throw error;
    }
  } catch (err) {
    logger.error('[discussions] deleteDiscussion failed:', err);
    throw err;
  }
}

// --- Discussion Replies ---

/**
 * Fetch replies for a discussion
 */
export async function getDiscussionReplies(discussionId: string): Promise<DiscussionReply[]> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('discussion_replies')
      .select(
        `
        *,
        author:profiles!discussion_replies_author_id_fkey (
          id, username, tag, avatar_url, role
        )
      `
      )
      .eq('discussion_id', discussionId)
      .order('created_at', { ascending: true });

    if (error) {
      logger.error('[discussions] Error fetching replies:', error);
      throw error;
    }

    const replies = (data || []).map(transformReply);

    if (user && replies.length > 0) {
      const replyIds = replies.map((r) => r.id);
      const { data: reactions } = await supabase
        .from('discussion_reply_reactions')
        .select('reply_id, reaction')
        .in('reply_id', replyIds)
        .eq('user_id', user.id);

      if (reactions) {
        const reactionMap = new Map(reactions.map((r) => [r.reply_id, r.reaction]));
        replies.forEach((r) => {
          r.user_reaction = (reactionMap.get(r.id) as string) || null;
        });
      }
    }

    return replies;
  } catch (err) {
    logger.error('[discussions] getDiscussionReplies failed:', err);
    throw err;
  }
}

/**
 * Create a reply in a discussion
 */
export async function createReply(
  discussionId: string,
  input: CreateReplyInput
): Promise<DiscussionReply> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('discussion_replies')
      .insert({
        discussion_id: discussionId,
        author_id: user.id,
        content: input.content,
        parent_id: input.parent_id || null,
      })
      .select(
        `
        *,
        author:profiles!discussion_replies_author_id_fkey (
          id, username, tag, avatar_url, role
        )
      `
      )
      .single();

    if (error) {
      logger.error('[discussions] Error creating reply:', error);
      throw error;
    }

    return transformReply(data);
  } catch (err) {
    logger.error('[discussions] createReply failed:', err);
    throw err;
  }
}

/**
 * Update a discussion reply. Caller must be reply author.
 */
export async function updateReply(
  replyId: string,
  content: string
): Promise<DiscussionReply> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('discussion_replies')
      .update({ content })
      .eq('id', replyId)
      .select(
        `
        *,
        author:profiles!discussion_replies_author_id_fkey (
          id, username, tag, avatar_url, role
        )
      `
      )
      .single();

    if (error) {
      logger.error('[discussions] Error updating reply:', error);
      throw error;
    }

    return transformReply(data);
  } catch (err) {
    logger.error('[discussions] updateReply failed:', err);
    throw err;
  }
}

/**
 * Delete a discussion reply
 */
export async function deleteReply(replyId: string): Promise<void> {
  try {
    const { error } = await supabase.from('discussion_replies').delete().eq('id', replyId);

    if (error) {
      logger.error('[discussions] Error deleting reply:', error);
      throw error;
    }
  } catch (err) {
    logger.error('[discussions] deleteReply failed:', err);
    throw err;
  }
}

// --- Reactions ---

/**
 * Toggle a reaction on a discussion reply by code (e.g. 'heart', 'like').
 * Returns updated reaction_counts, user_reaction, likes_count, dislikes_count.
 */
export async function reactToReply(
  replyId: string,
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

    const { data, error } = await supabase.rpc('toggle_discussion_reply_reaction', {
      p_reply_id: replyId,
      p_user_id: user.id,
      p_reaction: reactionCode,
    });

    if (error) {
      logger.error('[discussions] Error reacting to reply:', error);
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
    logger.error('[discussions] reactToReply failed:', err);
    throw err;
  }
}

/**
 * Toggle a reaction on a discussion topic by code (e.g. 'like', 'fire', 'heart').
 * Returns updated reaction_counts, user_reaction, likes_count, dislikes_count.
 */
export async function reactToDiscussion(
  discussionId: string,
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

    const { data, error } = await supabase.rpc('toggle_discussion_reaction', {
      p_discussion_id: discussionId,
      p_user_id: user.id,
      p_reaction: reactionCode,
    });

    if (error) {
      logger.error('[discussions] Error reacting to discussion:', error);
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
    logger.error('[discussions] reactToDiscussion failed:', err);
    throw err;
  }
}

/**
 * Accept a reply as the solution (Q&A)
 */
export async function acceptReply(
  discussionId: string,
  replyId: string
): Promise<{ action: string; reply_id: string }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase.rpc('accept_discussion_reply', {
      p_discussion_id: discussionId,
      p_reply_id: replyId,
      p_user_id: user.id,
    });

    if (error) {
      logger.error('[discussions] Error accepting reply:', error);
      throw error;
    }

    return data as { action: string; reply_id: string };
  } catch (err) {
    logger.error('[discussions] acceptReply failed:', err);
    throw err;
  }
}

// --- Polls ---

/**
 * Vote on a poll option
 */
export async function votePoll(
  pollId: string,
  optionId: string
): Promise<{ action: string; option_id: string }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase.rpc('vote_poll', {
      p_poll_id: pollId,
      p_option_id: optionId,
      p_user_id: user.id,
    });

    if (error) {
      logger.error('[discussions] Error voting on poll:', error);
      throw error;
    }

    return data as { action: string; option_id: string };
  } catch (err) {
    logger.error('[discussions] votePoll failed:', err);
    throw err;
  }
}
