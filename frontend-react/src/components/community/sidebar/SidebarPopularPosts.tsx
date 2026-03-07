/**
 * Popular posts sidebar block (for Posts page).
 * Shows trending posts by reactions in the last 24h.
 */
import { useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmId, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { useQuery } from '@tanstack/react-query';
import { ChartLineUp, ThumbsUp } from '@phosphor-icons/react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { getPosts } from '@/api/posts';
import { queryKeys } from '@/lib/queryConstants';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

export function SidebarPopularPosts() {
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.sidebarPopularPosts(realmSlug),
    queryFn: () =>
      getPosts({
        realmId: realmId ?? undefined,
        sort: 'popular',
        limit: 5,
      }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const posts = data?.posts ?? [];

  return (
    <SidebarCard>
      <SidebarCardHeader title={t('posts.sidebar.popular')} />
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-[var(--radius-md)] px-3 py-2 space-y-1">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 py-6 text-center">
          <ChartLineUp size={20} className="mx-auto text-muted-foreground/40 mb-1" />
          <p className="text-xs text-muted-foreground">{t('posts.sidebar.noPopular')}</p>
        </div>
      ) : (
        <div className="space-y-1">
          {posts.map((post) => (
            <button
              key={post.id}
              type="button"
              className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              onClick={() => navigate(`${communityBase}/posts/${post.id}`)}
            >
              <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                {post.content.slice(0, 100)}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                <span className="truncate max-w-[100px]">
                  {post.author.nickname || post.author.tag}
                </span>
                <span className="text-border shrink-0">&bull;</span>
                <span className="flex items-center gap-0.5">
                  <ThumbsUp className="h-3 w-3" />
                  {post.likes_count}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </SidebarCard>
  );
}
