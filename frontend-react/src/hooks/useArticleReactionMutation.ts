/**
 * Shared mutation for article reactions with optimistic updates and cache sync.
 * Use on ArticlePage, ArticleCard, ArticleCardSquare so behaviour is identical everywhere.
 * Also updates For You feed cache so reactions work on /for-you page.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reactToArticle } from '@/api/articles';
import { queryKeys } from '@/lib/queryConstants';
import type { Article, ArticlesResponse } from '@/types/article';
import type { ForYouFeedResponse } from '@/types/forYou';
import { logger } from '@/lib/logger';
import { useAuthStore } from '@/stores/authStore';

function updateForYouFeedArticle(
  old: ForYouFeedResponse | undefined,
  articleId: string,
  patch: Partial<Article>
): ForYouFeedResponse | undefined {
  if (!old?.data) return old;
  const idx = old.data.findIndex((item) => item.type === 'article' && item.data.id === articleId);
  if (idx === -1) return old;
  const list = [...old.data];
  const item = list[idx];
  if (item.type !== 'article') return old;
  list[idx] = { ...item, data: { ...item.data, ...patch } };
  return { ...old, data: list };
}

const POSITIVE_CODES = ['like', 'fire', 'heart', 'think', 'celebrate'];

export function useArticleReactionMutation(articleId: string, options?: { currentArticle?: Article | null }) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  return useMutation({
    mutationFn: ({ reaction }: { reaction: string }) => reactToArticle(articleId, reaction),
    onMutate: async ({ reaction }) => {
      const currentArticle =
        options?.currentArticle ??
        queryClient.getQueryData<Article>(queryKeys.article(articleId, userId ?? undefined));
      if (!currentArticle) return { previousArticle: undefined };

      const previousReaction = currentArticle.userReaction ?? null;
      const newUserReaction = previousReaction === reaction ? null : reaction;
      const counts = { ...(currentArticle.reaction_counts || {}) };
      if (previousReaction && counts[previousReaction] != null) {
        counts[previousReaction] = Math.max(0, (counts[previousReaction] ?? 0) - 1);
      }
      if (newUserReaction) {
        counts[newUserReaction] = (counts[newUserReaction] ?? 0) + 1;
      }
      const likes = POSITIVE_CODES.reduce((sum, code) => sum + (counts[code] ?? 0), 0);
      const optimisticArticle: Article = {
        ...currentArticle,
        userReaction: newUserReaction,
        reaction_counts: counts,
        likes,
        dislikes: counts['dislike'] ?? 0,
      };

      if (userId) {
        queryClient.setQueryData(queryKeys.article(articleId, userId), optimisticArticle);
      } else {
        queryClient.setQueryData(queryKeys.article(articleId, undefined), optimisticArticle);
      }
      queryClient.setQueriesData<ArticlesResponse>(
        { queryKey: queryKeys.articlesPrefix(), exact: false },
        (old) => {
          if (!old?.data) return old;
          const idx = old.data.findIndex((a) => a.id === articleId);
          if (idx === -1) return old;
          const list = [...old.data];
          list[idx] = { ...list[idx], ...optimisticArticle };
          return { ...old, data: list };
        }
      );
      queryClient.setQueriesData<ForYouFeedResponse>(
        { predicate: (q) => q.queryKey[0] === 'for-you' },
        (old) => updateForYouFeedArticle(old, articleId, optimisticArticle)
      );
      return { previousArticle: currentArticle };
    },
    onSuccess: (updatedArticle) => {
      const currentArticle = queryClient.getQueryData<Article>(queryKeys.article(articleId, userId ?? undefined));
      const merged = {
        ...updatedArticle,
        author: currentArticle?.author ?? updatedArticle.author,
        content: currentArticle?.content ?? updatedArticle.content ?? '',
        contentJSON: currentArticle?.contentJSON ?? updatedArticle.contentJSON,
        userReaction: updatedArticle.userReaction ?? null,
        reaction_counts: updatedArticle.reaction_counts,
        likes: updatedArticle.likes ?? currentArticle?.likes ?? 0,
        dislikes: updatedArticle.dislikes ?? currentArticle?.dislikes ?? 0,
      };
      queryClient.setQueryData(queryKeys.article(articleId, userId ?? undefined), merged);
      queryClient.setQueriesData<ArticlesResponse>(
        { queryKey: queryKeys.articlesPrefix(), exact: false },
        (old) => {
          if (!old?.data) return old;
          const idx = old.data.findIndex((a) => a.id === articleId);
          if (idx === -1) return old;
          const list = [...old.data];
          list[idx] = {
            ...list[idx],
            userReaction: updatedArticle.userReaction ?? null,
            reaction_counts: updatedArticle.reaction_counts,
            likes: updatedArticle.likes ?? 0,
            dislikes: updatedArticle.dislikes ?? 0,
          };
          return { ...old, data: list };
        }
      );
      queryClient.setQueriesData<ForYouFeedResponse>(
        { predicate: (q) => q.queryKey[0] === 'for-you' },
        (old) =>
          updateForYouFeedArticle(old, articleId, {
            userReaction: updatedArticle.userReaction ?? null,
            reaction_counts: updatedArticle.reaction_counts,
            likes: updatedArticle.likes ?? 0,
            dislikes: updatedArticle.dislikes ?? 0,
          })
      );
    },
    onError: (err, _variables, context) => {
      if (context?.previousArticle) {
        queryClient.setQueryData(queryKeys.article(articleId, userId ?? undefined), context.previousArticle);
        queryClient.setQueriesData<ArticlesResponse>(
          { queryKey: queryKeys.articlesPrefix(), exact: false },
          (old) => {
            if (!old?.data) return old;
            const idx = old.data.findIndex((a) => a.id === articleId);
            if (idx === -1) return old;
            const list = [...old.data];
            list[idx] = { ...list[idx], ...context.previousArticle };
            return { ...old, data: list };
          }
        );
        queryClient.setQueriesData<ForYouFeedResponse>(
          { predicate: (q) => q.queryKey[0] === 'for-you' },
          (old) => updateForYouFeedArticle(old, articleId, context.previousArticle)
        );
      }
      logger.error('useArticleReactionMutation failed', err);
    },
    gcTime: 0,
  });
}
