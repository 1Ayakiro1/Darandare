/**
 * For You — global feed from all realms (IT, Science, Life).
 * Route: /for-you. Uses for_you_feed RPC; renders native ArticleCard, PostCard, DiscussionCard per type.
 */
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getForYouFeed } from '@/api/forYou';
import { ArticleCard } from '@/components/ArticleCard';
import { PostCard } from '@/components/community/PostCard';
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog';
import { DiscussionCard } from '@/components/community/DiscussionCard';
import { ArticleCardSkeleton } from '@/components/skeletons/ArticleCardSkeleton';
import { PostCardSkeleton } from '@/components/skeletons/PostCardSkeleton';
import { ForYouCardSkeleton } from '@/components/skeletons/ForYouCardSkeleton';
import { useRealmsQuery } from '@/hooks/useRealm';
import { useAuthStore } from '@/stores/authStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTranslation } from '@/hooks/useTranslation';
import { useQueryClient } from '@tanstack/react-query';
import { DEFAULT_REALM_SLUG } from '@/lib/realms';
import { queryKeys, DEFAULT_STALE_TIME, LONG_GC_TIME } from '@/lib/queryConstants';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import type { ForYouFeedItem } from '@/types/forYou';
import { useAppShell } from '@/components/app-shell';
import {
  SidebarMyHubs,
} from '@/components/community/sidebar/SidebarMyHubs';
import {
  SidebarTrending,
} from '@/components/community/sidebar/SidebarTrending';
import {
  SidebarTopAuthors,
} from '@/components/community/sidebar/SidebarTopAuthors';
import {
  SidebarPopularPosts,
} from '@/components/community/sidebar/SidebarPopularPosts';
import {
  SidebarUnanswered,
} from '@/components/community/sidebar/SidebarUnanswered';

const PAGE_SIZE = 20;

/** Loading placeholder: mix of article, post, and generic card skeletons */
function ForYouFeedSkeletons() {
  return (
    <>
      <ArticleCardSkeleton />
      <PostCardSkeleton />
      <ArticleCardSkeleton />
      <PostCardSkeleton />
      <ForYouCardSkeleton />
    </>
  );
}

export default function ForYouPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { setRightPanelContent, setRightPanelOpen } = useAppShell();
  const [page, setPage] = useState(1);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);

  useDocumentTitle(t('forYou.title'));

  const { data: realmsList } = useRealmsQuery();
  const realmIdToSlug = useMemo(() => {
    const map = new Map<string, string>();
    if (!realmsList) return map;
    realmsList.forEach((r) => map.set(r.id, r.slug));
    return map;
  }, [realmsList]);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.forYou(page),
    queryFn: () => getForYouFeed({ page, pageSize: PAGE_SIZE }),
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const items = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const getRealmSlug = useCallback(
    (realmId: string | null) =>
      realmId != null ? realmIdToSlug.get(realmId) ?? DEFAULT_REALM_SLUG : DEFAULT_REALM_SLUG,
    [realmIdToSlug]
  );

  const handleArticleClick = useCallback(
    (articleId: string) => {
      const item = items.find((i) => i.type === 'article' && i.data.id === articleId);
      const slug = item ? getRealmSlug(item.realmId) : DEFAULT_REALM_SLUG;
      navigate(`/${slug}/community/articles/${articleId}`);
    },
    [items, getRealmSlug, navigate]
  );

  // Combined right panel for "For You": My hubs + Trending + Top authors + Popular posts + Unanswered
  useEffect(() => {
    setRightPanelContent(
      <div className="space-y-3 p-3 pt-4">
        <SidebarMyHubs />
        <SidebarTrending />
        <SidebarTopAuthors />
        <SidebarPopularPosts />
        <SidebarUnanswered />
      </div>
    );
    return () => {
      setRightPanelContent(null);
      setRightPanelOpen(false);
    };
  }, [setRightPanelContent, setRightPanelOpen]);

  return (
    <>
    <div className="min-h-screen bg-background">
      <main className="w-full px-4 sm:px-6 py-6 pb-24">
        <div className="space-y-4">
          {isLoading ? (
            <ForYouFeedSkeletons />
          ) : items.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">{t('forYou.empty')}</p>
          ) : (
            items
              .filter((item): item is ForYouFeedItem => item != null && item.data != null)
              .map((item: ForYouFeedItem) => {
                const realmSlug = getRealmSlug(item.realmId);
                const key = `${item.type}-${item.data.id}`;

                if (item.type === 'article') {
                  return (
                    <ArticleCard
                      key={key}
                      article={item.data}
                      onArticleClick={handleArticleClick}
                      realmSlugOverride={realmSlug}
                    />
                  );
                }
                if (item.type === 'post') {
                  return (
                    <PostCard
                      key={key}
                      post={item.data}
                      realmSlugOverride={realmSlug}
                      onReport={(target) => {
                        setReportTarget(target);
                        setReportOpen(true);
                      }}
                      onDeleted={() => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.forYou(page) });
                        queryClient.invalidateQueries({ queryKey: queryKeys.forYou() });
                      }}
                    />
                  );
                }
                if (item.type === 'discussion') {
                  return (
                    <DiscussionCard
                      key={key}
                      discussion={item.data}
                      realmSlugOverride={realmSlug}
                      reactionsDisabled={!user}
                    />
                  );
                }
                return null;
              })
          )}
        </div>

        {totalPages > 1 && (
          <nav aria-label={t('common.pagination')} className="mt-8 flex justify-center">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page > 1) setPage((p) => p - 1);
                    }}
                    aria-disabled={page <= 1}
                    className={page <= 1 ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || (p >= page - 2 && p <= page + 2))
                  .map((p, idx, arr) => (
                    <PaginationItem key={p}>
                      {idx > 0 && arr[idx - 1] !== p - 1 && (
                        <span className="px-2 text-muted-foreground">…</span>
                      )}
                      <PaginationLink
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          setPage(p);
                        }}
                        isActive={page === p}
                      >
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page < totalPages) setPage((p) => p + 1);
                    }}
                    aria-disabled={page >= totalPages}
                    className={page >= totalPages ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </nav>
        )}
      </main>
    </div>
      {reportTarget && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={(open) => {
            setReportOpen(open);
            if (!open) setReportTarget(null);
          }}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetLabel={reportTarget.label}
        />
      )}
    </>
  );
}
