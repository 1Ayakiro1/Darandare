/**
 * Posts Page — short-form community content feed.
 * 2-column layout matching the Articles page style.
 */
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, SlidersHorizontal, ThumbsUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PostCardSkeleton } from '@/components/skeletons/PostCardSkeleton';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { PostCard } from '@/components/community/PostCard';
import { MobileHorizontalSidebar, MobileSidebarCard } from '@/components/community/MobileHorizontalSidebar';
import { MobileSidebarMyHubs } from '@/components/community/MobileSidebarMyHubs';
import { PostsFiltersDrawer } from '@/components/community/PostsFiltersDrawer';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import { getPosts } from '@/api/posts';
import { getSubscribedChannels, getChannelIdsByHubIds } from '@/api/channels';
import { useHubSubscription } from '@/hooks/useHubSubscription';
import { queryKeys, DEFAULT_STALE_TIME, LONG_GC_TIME } from '@/lib/queryConstants';
import { cn } from '@/lib/utils';
import type { PostSortOption } from '@/types/post';

const PAGE_SIZE = 20;

export default function PostsPage() {
  const { t } = useTranslation();
  const tRef = useRef(t);
  tRef.current = t;
  const queryClient = useQueryClient();
  const communityBase = useCommunityBasePath();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { setRightPanelContent, setRightPanelOpen } = useAppShell();
  const [searchParams, setSearchParams] = useSearchParams();
  const { subscribedHubIds, handleSubscribeToHub } = useHubSubscription();

  const communityBaseRef = useRef(communityBase);
  const navigateRef = useRef(navigate);
  communityBaseRef.current = communityBase;
  navigateRef.current = navigate;

  useDocumentTitle(t('posts.title'));

  // State
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState<PostSortOption>(
    (searchParams.get('sort') as PostSortOption) || 'newest'
  );
  const [showFilters, setShowFilters] = useState(false);
  const tagFilter = searchParams.get('tag');
  const page = Number(searchParams.get('page')) || 1;

  // Subscribed channels (for feed: show posts from these when no single channel selected)
  const { data: subscribedChannels = [] } = useQuery({
    queryKey: queryKeys.subscribedChannels(),
    queryFn: getSubscribedChannels,
    enabled: !!user,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });
  const subscribedChannelIds = subscribedChannels.map((c) => c.id);

  // Phase 2: feed = subscribed channels + recommendation channels (by subscribed hubs)
  const { data: feedChannelIds, isLoading: isLoadingFeedChannels } = useQuery({
    queryKey: ['feed-channel-ids', subscribedChannelIds, subscribedHubIds],
    queryFn: async () => {
      const recIds = await getChannelIdsByHubIds(subscribedHubIds);
      const merged = new Set([...subscribedChannelIds, ...recIds]);
      return Array.from(merged);
    },
    enabled: subscribedChannelIds.length > 0 || subscribedHubIds.length > 0,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const feedChannelIdsList = feedChannelIds ?? [];

  const { data, isLoading, isError } = useQuery({
    queryKey: [...queryKeys.postsList(undefined, page, PAGE_SIZE, sort, searchQuery, tagFilter ?? null, user?.id), 'feed', feedChannelIdsList],
    queryFn: () =>
      getPosts({
        channelIds: feedChannelIdsList,
        sort,
        page,
        limit: PAGE_SIZE,
      }),
    enabled: feedChannelIdsList.length > 0,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const postsList = useMemo(() => data?.posts ?? [], [data?.posts]);
  const posts = postsList;
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const showFeedPlaceholder = !isLoading && !isLoadingFeedChannels && feedChannelIdsList.length === 0;

  // Computed popular tags (stable ref when posts unchanged)
  const popularTags = useMemo(() => {
    const tagMap = new Map<string, number>();
    postsList.forEach((p) => p.tags?.forEach((tag) => tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1)));
    return Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [postsList]);

  // Handlers
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams((prev) => {
      if (searchQuery) prev.set('q', searchQuery);
      else prev.delete('q');
      prev.delete('page');
      return prev;
    });
  };

  const handleSortChange = (newSort: PostSortOption) => {
    setSort(newSort);
    setSearchParams((prev) => {
      prev.set('sort', newSort);
      prev.delete('page');
      return prev;
    });
  };

  const handleTagClick = useCallback((tag: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (next.get('tag') === tag) next.delete('tag');
      else next.set('tag', tag);
      next.delete('page');
      return next;
    });
  }, [setSearchParams]);
  const handleTagClickRef = useRef(handleTagClick);
  handleTagClickRef.current = handleTagClick;

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      prev.set('page', String(newPage));
      return prev;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSort('newest');
    setSearchParams({});
  };

  const _handlePostCreated = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.postsPrefix() });
  };
  // Phase 1: post creation only from channel page (no editor on feed)

  // Data for mobile sidebar: popular posts (shared with SidebarPopularPosts via query key)
  const { data: popularPostsData } = useQuery({
    queryKey: ['sidebar-popular-posts'],
    queryFn: () => getPosts({ sort: 'popular', limit: 5 }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
  const popularPostsList = useMemo(
    () => popularPostsData?.posts ?? [],
    [popularPostsData?.posts]
  );

  // Stable primitive key: only re-set panel when this string changes (avoids loop from context re-renders).
  const rightPanelContentKey = useMemo(
    () =>
      [popularPostsList.length, popularTags.join(','), tagFilter ?? ''].join('\n'),
    [popularPostsList.length, popularTags, tagFilter]
  );

  const setRightPanelContentRef = useRef(setRightPanelContent);
  const setRightPanelOpenRef = useRef(setRightPanelOpen);
  setRightPanelContentRef.current = setRightPanelContent;
  setRightPanelOpenRef.current = setRightPanelOpen;

  // Desktop right panel: popular posts + popular tags (blogs section). Only call setters when content key changes.
  useEffect(() => {
    const setContent = setRightPanelContentRef.current;
    const setOpen = setRightPanelOpenRef.current;
    if (popularPostsList.length === 0 && popularTags.length === 0) {
      setContent(null);
      return () => {
        setContent(null);
        setOpen(false);
      };
    }
    const panel = (
      <div className="space-y-3 p-3 pt-4">
        <div className="rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden">
          <div className="mb-3 pb-2 border-b border-border/50 px-4 pt-4">
            <span className="text-sm font-semibold text-foreground">
              {tRef.current('posts.sidebar.popular')}
            </span>
          </div>
          <div className="px-4 pb-4 min-h-0 overflow-y-auto space-y-1">
            {popularPostsList.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                {tRef.current('posts.sidebar.noPopular')}
              </p>
            ) : (
              popularPostsList.slice(0, 5).map((post) => (
                <button
                  key={post.id}
                  type="button"
                  className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                  onClick={() => navigateRef.current(`${communityBaseRef.current}/posts/${post.id}`)}
                >
                  <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                    {post.title || post.content.slice(0, 100)}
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
              ))
            )}
          </div>
        </div>
        {popularTags.length > 0 && (
          <div className="rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden">
            <div className="mb-3 pb-2 border-b border-border/50 px-4 pt-4">
              <span className="text-sm font-semibold text-foreground">
                {tRef.current('home.tags.title')}
              </span>
            </div>
            <div className="px-4 pb-4 flex flex-wrap gap-2">
              {popularTags.map((tag) => {
                const isActive = tagFilter === tag;
                return (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className={cn(
                      'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                        : 'bg-primary/10 text-primary hover:bg-primary/15'
                    )}
                    onClick={() => handleTagClickRef.current(tag)}
                    aria-pressed={isActive}
                  >
                    {tag}
                  </Badge>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
    setContent(panel);
    return () => {
      setRightPanelContentRef.current(null);
      setRightPanelOpenRef.current(false);
    };
  // Only depend on primitive key so effect does not re-run on context re-renders (avoids update loop).
  }, [rightPanelContentKey]);

  const _mobileSidebar = (
    <MobileHorizontalSidebar>
      {/* My Hubs card */}
      <MobileSidebarMyHubs />
      {/* Popular Posts card */}
      <MobileSidebarCard>
        <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('posts.sidebar.popular')}</span>
        </div>
        {popularPostsList.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            {t('posts.sidebar.noPopular')}
          </p>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1">
            {popularPostsList.slice(0, 5).map((post) => (
              <button
                key={post.id}
                type="button"
                className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover"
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
      </MobileSidebarCard>

      {/* Popular Tags card */}
      <MobileSidebarCard>
          <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
            <span className="text-sm font-semibold text-foreground">{t('home.tags.title')}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {popularTags.map((tag) => {
              const isActive = tagFilter === tag;
              return (
                <Badge
                  key={tag}
                  variant="secondary"
                  className={cn(
                    'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                      : 'bg-primary/10 text-primary hover:bg-primary/15'
                  )}
                  onClick={() => handleTagClick(tag)}
                  aria-pressed={isActive}
                >
                  {tag}
                </Badge>
              );
            })}
          </div>
        </MobileSidebarCard>
    </MobileHorizontalSidebar>
  );

  const feedContent = (
      <div className="space-y-5">
        {/* Feed placeholder when no channel subscriptions */}
        {showFeedPlaceholder && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('posts.feedPlaceholder')}</p>
              <Button variant="outline" onClick={() => navigate(`${communityBase}/posts/catalog`)} className="mt-4 min-w-[44px]">
                {t('appShell.secondPanel.posts.catalog')}
              </Button>
            </CardContent>
          </Card>
        )}

        {!showFeedPlaceholder && (
          <>
        {/* Toolbar: search + filter button */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {/* Search */}
            <form onSubmit={handleSearch} className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
              <Input
                type="text"
                placeholder={t('posts.search.placeholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 text-sm rounded-[var(--radius-sm)] border-border/60 bg-surface-subtle"
              />
            </form>

            {/* Filter button */}
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0 border-border/60 bg-surface-subtle"
              onClick={() => setShowFilters(true)}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </div>

          {/* Active filters */}
          {(tagFilter || sort !== 'newest') && (
            <div className="flex items-center gap-2 flex-wrap">
              {sort !== 'newest' && (
                <Badge
                  variant="secondary"
                  className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 text-xs"
                  onClick={() => handleSortChange('newest')}
                >
                  {t(`posts.sort.${sort}`)} &times;
                </Badge>
              )}
              {tagFilter && (
                <Badge
                  variant="secondary"
                  className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 text-xs"
                  onClick={() => handleTagClick(tagFilter)}
                >
                  #{tagFilter} &times;
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2"
                onClick={handleClearFilters}
              >
                {t('common.clearAll')}
              </Button>
            </div>
          )}
        </div>

        {/* Filters drawer */}
        <PostsFiltersDrawer
          open={showFilters}
          onOpenChange={setShowFilters}
          sort={sort}
          selectedTag={tagFilter}
          allTags={popularTags}
          onApply={({ sort: newSort, tag }) => {
            handleSortChange(newSort);
            if (tag !== tagFilter) {
              handleTagClick(tag || '');
            }
          }}
          onClear={handleClearFilters}
        />

        {/* Posts feed */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <PostCardSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <Card className="border-destructive/50">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('common.error')}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t('posts.error')}</p>
              <Button
                variant="outline"
                onClick={() => queryClient.invalidateQueries({ queryKey: ['posts'] })}
                className="mt-4"
              >
                {t('common.retry')}
              </Button>
            </CardContent>
          </Card>
        ) : posts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('posts.empty')}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t('posts.emptyDescription')}</p>
              <Button variant="outline" onClick={handleClearFilters} className="mt-4">
                {t('posts.clearFilters')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                subscribedHubIds={subscribedHubIds}
                onSubscribeToHub={user ? handleSubscribeToHub : undefined}
                isFromSubscribedChannel={subscribedChannelIds.includes(post.channel_id)}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              {page > 1 && (
                <PaginationItem>
                  <PaginationPrevious onClick={() => handlePageChange(page - 1)} />
                </PaginationItem>
              )}
              {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                const p = i + 1;
                return (
                  <PaginationItem key={p}>
                    <PaginationLink isActive={p === page} onClick={() => handlePageChange(p)}>
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}
              {page < totalPages && (
                <PaginationItem>
                  <PaginationNext onClick={() => handlePageChange(page + 1)} />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        )}
          </>
        )}
      </div>
  );

  return (
    <main id="main" className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
      <div className="space-y-6 min-w-0 w-full max-w-full">
        {feedContent}
      </div>
    </main>
  );
}
