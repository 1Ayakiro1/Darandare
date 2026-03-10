/**
 * Shared mutation for discussion reactions with optimistic updates and cache sync.
 * Use on DiscussionCard (list), DiscussionDetailPage so behaviour is identical everywhere.
 * Also updates For You feed cache so reactions work on /for-you page.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reactToDiscussion } from '@/api/discussions';
import type { Discussion } from '@/types/discussion';
import type { ForYouFeedResponse } from '@/types/forYou';
import { logger } from '@/lib/logger';

function updateForYouFeedDiscussion(
  old: ForYouFeedResponse | undefined,
  discussionId: string,
  patch: Partial<Discussion>
): ForYouFeedResponse | undefined {
  if (!old?.data) return old;
  const idx = old.data.findIndex((item) => item.type === 'discussion' && item.data.id === discussionId);
  if (idx === -1) return old;
  const list = [...old.data];
  const item = list[idx];
  if (item.type !== 'discussion') return old;
  list[idx] = { ...item, data: { ...item.data, ...patch } };
  return { ...old, data: list };
}

type DiscussionListData = { discussions: Discussion[]; total?: number };

function updateDiscussionInList(
  list: DiscussionListData | undefined,
  discussionId: string,
  patch: Partial<Discussion>
): DiscussionListData | undefined {
  if (!list?.discussions) return list;
  const idx = list.discussions.findIndex((d) => d.id === discussionId);
  if (idx === -1) return list;
  const discussions = [...list.discussions];
  discussions[idx] = { ...discussions[idx], ...patch };
  return { ...list, discussions };
}

export function useDiscussionReactionMutation(
  discussionId: string,
  options?: { currentDiscussion?: Discussion | null; realmId?: string | null }
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reaction }: { reaction: string }) => reactToDiscussion(discussionId, reaction),
    onMutate: async ({ reaction }) => {
      const currentDiscussion =
        options?.currentDiscussion ??
        queryClient.getQueryData<Discussion>(['discussion', discussionId, options?.realmId ?? '']);
      if (!currentDiscussion) return { previousDiscussion: undefined };

      const previousReaction = currentDiscussion.user_reaction ?? null;
      const newUserReaction = previousReaction === reaction ? null : reaction;
      const counts = { ...(currentDiscussion.reaction_counts || {}) };
      if (previousReaction && counts[previousReaction] != null) {
        counts[previousReaction] = Math.max(0, (counts[previousReaction] ?? 0) - 1);
      }
      if (newUserReaction) {
        counts[newUserReaction] = (counts[newUserReaction] ?? 0) + 1;
      }
      const positiveCodes = ['like', 'fire', 'heart', 'think', 'celebrate'];
      const likes_count = positiveCodes.reduce((s, c) => s + (counts[c] ?? 0), 0);
      const dislikes_count = counts['dislike'] ?? 0;
      const optimisticDiscussion: Discussion = {
        ...currentDiscussion,
        user_reaction: newUserReaction,
        reaction_counts: counts,
        likes_count,
        dislikes_count,
      };

      queryClient.setQueryData(
        ['discussion', discussionId, options?.realmId ?? ''],
        optimisticDiscussion
      );
      queryClient.setQueriesData<DiscussionListData>(
        { predicate: (q) => q.queryKey[0] === 'discussions' || q.queryKey[0] === 'sidebar-hot-discussions' },
        (old) => updateDiscussionInList(old, discussionId, optimisticDiscussion)
      );
      queryClient.setQueriesData<ForYouFeedResponse>(
        { predicate: (q) => q.queryKey[0] === 'for-you' },
        (old) => updateForYouFeedDiscussion(old, discussionId, optimisticDiscussion)
      );
      return { previousDiscussion: currentDiscussion };
    },
    onSuccess: (result) => {
      const patch = {
        user_reaction: result.user_reaction ?? null,
        reaction_counts: result.reaction_counts,
        likes_count: result.likes_count,
        dislikes_count: result.dislikes_count,
      };
      queryClient.setQueryData<Discussion>(
        ['discussion', discussionId, options?.realmId ?? ''],
        (old) => (old ? { ...old, ...patch } : old)
      );
      queryClient.setQueriesData<DiscussionListData>(
        { predicate: (q) => q.queryKey[0] === 'discussions' || q.queryKey[0] === 'sidebar-hot-discussions' },
        (old) => updateDiscussionInList(old, discussionId, patch)
      );
      queryClient.setQueriesData<ForYouFeedResponse>(
        { predicate: (q) => q.queryKey[0] === 'for-you' },
        (old) => updateForYouFeedDiscussion(old, discussionId, patch)
      );
    },
    onError: (err, _variables, context) => {
      if (context?.previousDiscussion) {
        queryClient.setQueryData(
          ['discussion', discussionId, options?.realmId ?? ''],
          context.previousDiscussion
        );
        queryClient.setQueriesData<DiscussionListData>(
          { predicate: (q) => q.queryKey[0] === 'discussions' || q.queryKey[0] === 'sidebar-hot-discussions' },
          (old) => updateDiscussionInList(old, discussionId, context.previousDiscussion!)
        );
        queryClient.setQueriesData<ForYouFeedResponse>(
          { predicate: (q) => q.queryKey[0] === 'for-you' },
          (old) => updateForYouFeedDiscussion(old, discussionId, context.previousDiscussion)
        );
      }
      logger.error('useDiscussionReactionMutation failed', err);
    },
    gcTime: 0,
  });
}
