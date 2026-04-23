/**
 * Discussions Page — Q&A, threads, and polls with Discord-style channels.
 * 3-column layout: channels (left) + content (center) + sidebar (right).
 */
import { useState, useMemo, useEffect, useRef, Fragment } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MagnifyingGlass, SlidersHorizontal, ListBullets, Question, Flame } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { DiscussionCard } from '@/components/community/DiscussionCard';
import { AdCard } from '@/components/community/AdCard';
import { useFeedAds } from '@/hooks/useFeedAds';
import { DiscussionChannels } from '@/components/community/DiscussionChannels';
import { MobileHorizontalSidebar, MobileSidebarCard } from '@/components/community/MobileHorizontalSidebar';
import { DiscussionsFiltersDrawer } from '@/components/community/DiscussionsFiltersDrawer';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { useCommandPaletteStore } from '@/stores/commandPaletteStore';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import { getDiscussions, getDiscussionsByAuthor } from '@/api/discussions';
import { getDiscussionCategories } from '@/api/discussionCategories';
import { getDiscussionCategoryDisplayName, getDiscussionCategoryGroupDisplayName } from '@/lib/discussion-i18n';
import type { DiscussionType, DiscussionStatus, DiscussionSortOption } from '@/types/discussion';

const PAGE_SIZE = 20;

const BOTTOM_BAR_BREAKPOINT = '(max-width: 1023px)';

export default function DiscussionsPage() {
  const { t } = useTranslation();
  const hasBottomBar = useMediaQuery(BOTTOM_BAR_BREAKPOINT);
  const { setRightActions, setRightPanelContent, setRightPanelOpen, setCustomTitle, setPageTitle } = useAppShell();
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  useDocumentTitle(t('discussions.title'));

  // State
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState<DiscussionSortOption>(
    (searchParams.get('sort') as DiscussionSortOption) || 'newest'
  );
  const [showFilters, setShowFilters] = useState(false);
  const initialTypeParam = searchParams.get('type');
  const initialTypeFilter: DiscussionType | 'all' =
    initialTypeParam === 'discussion' || initialTypeParam === 'poll'
      ? (initialTypeParam as DiscussionType)
      : 'all';
  const [typeFilter, setTypeFilter] = useState<DiscussionType | 'all'>(initialTypeFilter);
  const [statusFilter] = useState<DiscussionStatus | undefined>(
    (searchParams.get('status') as DiscussionStatus) || undefined
  );
  const categorySlug = searchParams.get('channel');
  const tagFilter = searchParams.get('tag');
  const tabParam = searchParams.get('tab');
  const page = Number(searchParams.get('page')) || 1;
  const isMyTopics = tabParam === 'mine';

  // Categories (for mapping channel slug -> category id for RPC)
  const { data: categoryGroups = [] } = useQuery({
    queryKey: ['discussion-categories', realmId ?? ''],
    queryFn: () => getDiscussionCategories(realmId ?? null),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const categoryId = useMemo(() => {
    if (!categorySlug || !categoryGroups.length) return undefined;
    for (const group of categoryGroups) {
      const match = group.categories.find((cat) => cat.slug === categorySlug);
      if (match) return match.id;
    }
    return undefined;
  }, [categorySlug, categoryGroups]);

  // Keep search query in sync with URL (e.g. when set from command palette or link)
  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  // Query: "Мои темы" (tab=mine) uses getDiscussionsByAuthor, otherwise search_discussions
  const { data, isLoading, isError } = useQuery({
    queryKey: [
      'discussions',
      isMyTopics ? 'mine' : 'list',
      page,
      PAGE_SIZE,
      sort,
      typeFilter,
      statusFilter,
      searchQuery,
      tagFilter,
      categorySlug,
      categoryId,
      isMyTopics ? user?.uuid : user?.id,
      realmId ?? '',
    ],
    queryFn: () =>
      isMyTopics && user?.uuid
        ? getDiscussionsByAuthor(user.uuid, {
            realmId: realmId ?? undefined,
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
          })
        : getDiscussions({
            search: searchQuery || undefined,
            tags: tagFilter ? [tagFilter] : undefined,
            type: typeFilter === 'all' ? undefined : typeFilter,
            status: statusFilter,
            sort,
            page,
            limit: PAGE_SIZE,
            realmId: realmId ?? undefined,
            categoryId,
          }),
    enabled: !isMyTopics || !!user?.uuid,
    retry: (failureCount, error) => {
      const err = error as { code?: string };
      if (err?.code === '22P02') return false;
      return failureCount < 2;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const discussions = data?.discussions ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Interleave ads into discussion feed (no ads shown if none active)
  const discussionFeedEntries = useFeedAds(discussions, 'feed_discussion');

  // Computed popular tags
  const popularTags = useMemo(() => {
    const tagMap = new Map<string, number>();
    discussions.forEach((d) =>
      d.tags?.forEach((tag) => tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1))
    );
    return Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [discussions]);

  const handleTypeChange = (newType: DiscussionType | 'all') => {
    setTypeFilter(newType);
    setSearchParams((prev) => {
      if (newType === 'all') prev.delete('type');
      else prev.set('type', newType);
      prev.delete('page');
      return prev;
    });
  };

  const handleSortChange = (newSort: DiscussionSortOption) => {
    setSort(newSort);
    setSearchParams((prev) => {
      prev.set('sort', newSort);
      prev.delete('page');
      return prev;
    });
  };

  const handleCategorySelect = (slug: string | null) => {
    setSearchParams((prev) => {
      if (slug) prev.set('channel', slug);
      else prev.delete('channel');
      prev.delete('page');
      return prev;
    });
  };

  const handleTagClick = (tag: string) => {
    setSearchParams((prev) => {
      if (prev.get('tag') === tag) prev.delete('tag');
      else prev.set('tag', tag);
      prev.delete('page');
      return prev;
    });
  };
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
    setTypeFilter('all');
    setSearchParams({});
  };

  // TopBar title as breadcrumbs: either
  // - "Все обсуждения / Мои темы" / [Категория]
  // - or "[Группа категорий] / [Категория]" when a category is selected
  useEffect(() => {
    const baseLabel = t('appShell.secondPanel.discussions.allDiscussions');
    const myTopicsLabel = t('appShell.secondPanel.discussions.myTopics');

    let categoryLabel: string | null = null;
    let groupLabel: string | null = null;
    if (categorySlug && categoryGroups.length) {
      for (const group of categoryGroups) {
        const match = group.categories.find((cat) => cat.slug === categorySlug);
        if (match) {
          // Use same helpers as left sidebar so labels match exactly.
          categoryLabel = getDiscussionCategoryDisplayName(match.slug, t, match.name);
          groupLabel = getDiscussionCategoryGroupDisplayName(group.group_name, t);
          break;
        }
      }
    }

    let crumbs: string[] = [];

    if (categoryLabel && groupLabel) {
      // When a category is selected, show its group + category
      crumbs = [groupLabel, categoryLabel];
    } else if (isMyTopics && !categoryLabel) {
      // For \"My topics\" without specific category, show just \"Мои темы\"
      crumbs = [myTopicsLabel];
    } else {
      // Fallback: base discussions title + optional category
      crumbs = [baseLabel];
      if (categoryLabel) crumbs.push(categoryLabel);
    }

    const node = (
      <Breadcrumb className="min-w-0 flex-1 overflow-hidden" aria-label={baseLabel}>
        <BreadcrumbList className="flex items-center gap-1.5 break-words text-muted-foreground sm:gap-2.5 min-w-0 flex-nowrap overflow-hidden text-base sm:text-lg font-semibold">
          {/* Root: Discussions */}
          <BreadcrumbItem className="shrink-0">
            <BreadcrumbPage className="truncate font-semibold text-foreground">
              {crumbs[0]}
            </BreadcrumbPage>
          </BreadcrumbItem>
          {crumbs.slice(1).map((label, index) => (
            <Fragment key={`${label}-${index}`}>
              <BreadcrumbSeparator>/</BreadcrumbSeparator>
              <BreadcrumbItem className="min-w-0 shrink">
                <BreadcrumbPage className="truncate font-semibold text-foreground">
                  {label}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    );

    setPageTitle(null);
    setCustomTitle(node);

    return () => {
      setCustomTitle(null);
      setPageTitle(null);
    };
  }, [t, communityBase, categorySlug, categoryGroups, isMyTopics, setCustomTitle, setPageTitle]);

  // Left panel
  const leftPanel = (
    <DiscussionChannels
      activeCategorySlug={categorySlug}
      onCategorySelect={handleCategorySelect}
    />
  );

  // Data for mobile sidebar
  const { data: unansweredData } = useQuery({
    queryKey: ['sidebar-unanswered', realmId ?? ''],
    queryFn: () =>
      getDiscussions({
        status: 'open',
        sort: 'unanswered',
        limit: 5,
        realmId: realmId ?? undefined,
      }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
  const unansweredList = unansweredData?.discussions ?? [];

  const { data: hotData } = useQuery({
    queryKey: ['sidebar-hot-discussions', realmId ?? ''],
    queryFn: () => getDiscussions({ sort: 'active', limit: 5, realmId: realmId ?? undefined }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
  const hotList = hotData?.discussions ?? [];

  const mobileSidebar = (
    <MobileHorizontalSidebar>
      {/* Unanswered Questions card */}
      <MobileSidebarCard>
        <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('discussions.sidebar.unanswered')}</span>
        </div>
        {unansweredList.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Question size={20} className="mx-auto text-muted-foreground/40 mb-1" />
              <p className="text-xs text-muted-foreground">{t('discussions.sidebar.allAnswered')}</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1">
            {unansweredList.slice(0, 5).map((q) => (
              <button
                key={q.id}
                type="button"
                className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                onClick={() => navigate(`${communityBase}/discussions/${q.id}`)}
              >
                <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                  {q.title}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                  {q.author.username || q.author.tag}
                </p>
              </button>
            ))}
          </div>
        )}
      </MobileSidebarCard>

      {/* Hot Discussions card */}
      <MobileSidebarCard>
        <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('discussions.sidebar.hot')}</span>
        </div>
        {hotList.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Flame className="h-5 w-5 mx-auto text-muted-foreground/40 mb-1" />
              <p className="text-xs text-muted-foreground">{t('discussions.sidebar.noHot')}</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1">
            {hotList.slice(0, 5).map((d) => (
              <button
                key={d.id}
                type="button"
                className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                onClick={() => navigate(`${communityBase}/discussions/${d.id}`)}
              >
                <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                  {d.title}
                </p>
              </button>
            ))}
          </div>
        )}
      </MobileSidebarCard>

      {/* Popular Tags card */}
      {popularTags.length > 0 && (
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
                      : 'bg-primary/5 text-primary hover:bg-primary/10'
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
      )}
    </MobileHorizontalSidebar>
  );

  // Right panel: Unanswered, Hot, Popular tags (same as mobile sidebar, desktop column)
  useEffect(() => {
    const panel = (
      <div className="space-y-3 p-3 pt-4">
        <div className="rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden">
          <div className="mb-3 pb-2 border-b border-border/50 px-4 pt-4">
            <span className="text-sm font-semibold text-foreground">{t('discussions.sidebar.unanswered')}</span>
          </div>
          <div className="px-4 pb-4 min-h-0 overflow-y-auto space-y-1">
            {unansweredList.length === 0 ? (
              <div className="flex items-center justify-center py-4">
                <div className="text-center">
                  <Question size={20} className="mx-auto text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">{t('discussions.sidebar.allAnswered')}</p>
                </div>
              </div>
            ) : (
              unansweredList.slice(0, 5).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                  onClick={() => navigate(`${communityBase}/discussions/${q.id}`)}
                >
                  <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                    {q.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                    {q.author.username || q.author.tag}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
        <div className="rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden">
          <div className="mb-3 pb-2 border-b border-border/50 px-4 pt-4">
            <span className="text-sm font-semibold text-foreground">{t('discussions.sidebar.hot')}</span>
          </div>
          <div className="px-4 pb-4 min-h-0 overflow-y-auto space-y-1">
            {hotList.length === 0 ? (
              <div className="flex items-center justify-center py-4">
                <div className="text-center">
                  <Flame className="h-5 w-5 mx-auto text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">{t('discussions.sidebar.noHot')}</p>
                </div>
              </div>
            ) : (
              hotList.slice(0, 5).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                  onClick={() => navigate(`${communityBase}/discussions/${d.id}`)}
                >
                  <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                    {d.title}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
        {popularTags.length > 0 && (
          <div className="rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden">
            <div className="mb-3 pb-2 border-b border-border/50 px-4 pt-4">
              <span className="text-sm font-semibold text-foreground">{t('home.tags.title')}</span>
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
                        : 'bg-primary/5 text-primary hover:bg-primary/10'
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
    setRightPanelContent(panel);
    return () => {
      setRightPanelContent(null);
      setRightPanelOpen(false);
    };
  }, [
    unansweredList,
    hotList,
    popularTags,
    tagFilter,
    communityBase,
    navigate,
    t,
    setRightPanelContent,
    setRightPanelOpen,
  ]);

  // TopBar right actions (search, view format, filters) — same style as Home/Articles
  useEffect(() => {
    const openCommandPalette = () => useCommandPaletteStore.getState().setOpen(true);
    const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform ?? navigator.userAgent ?? '');
    const searchShortcut = isMac ? t('home.search.shortcutMac') : t('home.search.shortcutWin');
    const searchButtonTitle = t('home.search.buttonTitle', { shortcut: searchShortcut });

      const rightNode = (
        <div className="flex items-center gap-0.5">
          {!hasBottomBar && (
            <button
              type="button"
              onClick={openCommandPalette}
              className="group relative flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
              aria-label={searchButtonTitle}
              title={searchButtonTitle}
            >
              <MagnifyingGlass size={20} />
              <span className="absolute -bottom-0.5 -right-0.5 rounded bg-muted/60 px-1 text-[8px] font-normal text-muted-foreground/50 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden>
                {searchShortcut}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters(true)}
            className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            aria-label={t('home.filters.title')}
          >
            <SlidersHorizontal className="h-5 w-5" />
          </button>
        </div>
      );
    setRightActions(rightNode);
    return () => setRightActions(null);
  }, [setRightActions, t, setShowFilters, hasBottomBar]);

  // \"Активные фильтры\" в строке чипов показываем только для фильтров из drawer (тип/тег/сортировка),
  // но не для выбора категории слева — для неё уже есть breadcrumbs.
  const hasActiveFilters = !!(tagFilter || typeFilter !== 'all' || sort !== 'newest')

  const discussionsFeed = (
    <>
      {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card
                key={i}
                className="border-0 shadow-none bg-surface-subtle overflow-hidden"
              >
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Card className="border-0 shadow-none bg-surface-subtle">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('common.error')}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t('discussions.error')}</p>
              <Button
                variant="outline"
                onClick={() =>
                  queryClient.invalidateQueries({ queryKey: ['discussions'] })
                }
                className="mt-4"
              >
                {t('common.retry')}
              </Button>
            </CardContent>
          </Card>
        ) : discussions.length === 0 ? (
          <Card className="border-0 shadow-none bg-surface-subtle">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              {isMyTopics && !user ? (
                <>
                  <p className="text-lg font-medium">{t('discussions.myTopicsSignIn')}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t('discussions.myTopicsSignInDescription')}
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => navigate('/auth')}
                  >
                    {t('auth.signIn')}
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-lg font-medium">{t('discussions.empty')}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t('discussions.emptyDescription')}
                  </p>
                  <Button variant="outline" onClick={handleClearFilters} className="mt-4">
                    {t('discussions.clearFilters')}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {discussionFeedEntries.map((entry) =>
              entry.type === 'ad' ? (
                <AdCard key={`ad-${entry.data.id}`} ad={entry.data} context="feed" />
              ) : (
                <DiscussionCard
                  key={entry.data.id}
                  discussion={entry.data}
                  reactionsDisabled={!user}
                />
              )
            )}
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
                    <PaginationLink
                      isActive={p === page}
                      onClick={() => handlePageChange(p)}
                    >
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
  )

  const feedContent = (
    <div className="space-y-5">
      {hasActiveFilters && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            {typeFilter !== 'all' && (
              <Badge
                variant="secondary"
                className="cursor-pointer bg-primary/5 text-primary hover:bg-primary/10 text-xs"
                onClick={() => handleTypeChange('all')}
              >
                {t(
                  `discussions.filter.${
                    typeFilter === 'discussion'
                      ? 'discussions'
                      : typeFilter === 'poll'
                        ? 'polls'
                        : 'discussions'
                  }`,
                )}{' '}
                &times;
              </Badge>
            )}
            {sort !== 'newest' && (
              <Badge
                variant="secondary"
                className="cursor-pointer bg-primary/5 text-primary hover:bg-primary/10 text-xs"
                onClick={() => handleSortChange('newest')}
              >
                {t(`discussions.sort.${sort}`)} &times;
              </Badge>
            )}
            {tagFilter && (
              <Badge
                variant="secondary"
                className="cursor-pointer bg-primary/5 text-primary hover:bg-primary/10 text-xs"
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
        </div>
      )}
      <DiscussionsFiltersDrawer
        open={showFilters}
        onOpenChange={setShowFilters}
        sort={sort}
        typeFilter={typeFilter}
        selectedTag={tagFilter}
        allTags={popularTags}
        onApply={({ sort: newSort, type: newType, tag }) => {
          handleSortChange(newSort);
          handleTypeChange(newType);
          if (tag !== tagFilter) {
            handleTagClick(tag || '');
          }
        }}
        onClear={handleClearFilters}
      />
      {discussionsFeed}
    </div>
  );

  return (
    <main id="main" className="container space-y-6 sm:space-y-8 lg:space-y-10 pt-4 sm:pt-6 pb-4 sm:pb-6 px-4 sm:px-6">
      <div className="space-y-6 min-w-0 w-full max-w-full">
        {feedContent}
      </div>
    </main>
  );
}
