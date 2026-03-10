/**
 * Shared mutation for post reactions with optimistic updates and cache sync.
 * Use on PostCard, PostDetailPage so behaviour is identical everywhere.
 * Also updates For You feed cache so reactions work on /for-you page.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reactToPost } from '@/api/posts';
import { queryKeys } from '@/lib/queryConstants';
import type { Post } from '@/types/post';
import type { ForYouFeedResponse } from '@/types/forYou';
import { logger } from '@/lib/logger';
import { useAuthStore } from '@/stores/authStore';

function updateForYouFeedPost(
  old: ForYouFeedResponse | undefined,
  postId: string,
  patch: Partial<Post>
): ForYouFeedResponse | undefined {
  if (!old?.data) return old;
  const idx = old.data.findIndex((item) => item.type === 'post' && item.data.id === postId);
  if (idx === -1) return old;
  const list = [...old.data];
  const item = list[idx];
  if (item.type !== 'post') return old;
  list[idx] = { ...item, data: { ...item.data, ...patch } };
  return { ...old, data: list };
}

type PostListData = { posts?: Post[]; total?: number };

function updatePostInList(list: PostListData | undefined, postId: string, patch: Partial<Post>): PostListData | undefined {
  if (!list?.posts) return list;
  const idx = list.posts.findIndex((p) => p.id === postId);
  if (idx === -1) return list;
  const posts = [...list.posts];
  posts[idx] = { ...posts[idx], ...patch };
  return { ...list, posts };
}

export function usePostReactionMutation(postId: string, options?: { currentPost?: Post | null; realmSlug?: string }) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  return useMutation({
    mutationFn: ({ reaction }: { reaction: string }) => reactToPost(postId, reaction),
    onMutate: async ({ reaction }) => {
      const currentPost =
        options?.currentPost ?? queryClient.getQueryData<Post>(queryKeys.post(postId, options?.realmSlug));
      if (!currentPost) return { previousPost: undefined };

      const previousReaction = currentPost.user_reaction ?? null;
      const newUserReaction = previousReaction === reaction ? null : reaction;
      const counts = { ...(currentPost.reaction_counts || {}) };
      if (previousReaction && counts[previousReaction] != null) {
        counts[previousReaction] = Math.max(0, (counts[previousReaction] ?? 0) - 1);
      }
      if (newUserReaction) {
        counts[newUserReaction] = (counts[newUserReaction] ?? 0) + 1;
      }
      const positiveCodes = ['like', 'fire', 'heart', 'think', 'celebrate'];
      const likes_count = positiveCodes.reduce((s, c) => s + (counts[c] ?? 0), 0);
      const dislikes_count = counts['dislike'] ?? 0;
      const optimisticPost: Post = {
        ...currentPost,
        user_reaction: newUserReaction,
        reaction_counts: counts,
        likes_count,
        dislikes_count,
      };

      queryClient.setQueryData(queryKeys.post(postId, options?.realmSlug), optimisticPost);
      queryClient.setQueriesData<PostListData>(
        { queryKey: queryKeys.postsPrefix(), exact: false },
        (old) => updatePostInList(old, postId, optimisticPost)
      );
      queryClient.setQueriesData<ForYouFeedResponse>(
        { predicate: (q) => q.queryKey[0] === 'for-you' },
        (old) => updateForYouFeedPost(old, postId, optimisticPost)
      );
      return { previousPost: currentPost };
    },
    onSuccess: (result) => {
      const patch = {
        user_reaction: result.user_reaction ?? null,
        reaction_counts: result.reaction_counts,
        likes_count: result.likes_count,
        dislikes_count: result.dislikes_count,
      };
      queryClient.setQueryData<Post>(queryKeys.post(postId, options?.realmSlug), (old) =>
        old ? { ...old, ...patch } : old
      );
      queryClient.setQueriesData<PostListData>(
        { queryKey: queryKeys.postsPrefix(), exact: false },
        (old) => updatePostInList(old, postId, patch)
      );
      queryClient.setQueriesData<ForYouFeedResponse>(
        { predicate: (q) => q.queryKey[0] === 'for-you' },
        (old) => updateForYouFeedPost(old, postId, patch)
      );
    },
    onError: (err, _variables, context) => {
      if (context?.previousPost) {
        queryClient.setQueryData(queryKeys.post(postId, options?.realmSlug), context.previousPost);
        queryClient.setQueriesData<PostListData>(
          { queryKey: queryKeys.postsPrefix(), exact: false },
          (old) => updatePostInList(old, postId, context.previousPost!)
        );
        queryClient.setQueriesData<ForYouFeedResponse>(
          { predicate: (q) => q.queryKey[0] === 'for-you' },
          (old) => updateForYouFeedPost(old, postId, context.previousPost)
        );
      }
      logger.error('usePostReactionMutation failed', err);
    },
    gcTime: 0,
  });
}
