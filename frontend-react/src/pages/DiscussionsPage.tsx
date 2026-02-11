/**
 * Discussions Page — Q&A, threads, and polls with Discord-style channels.
 * 3-column layout: channels (left) + content (center) + sidebar (right).
 */
import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, SlidersHorizontal, Menu } from 'lucide-react';
import { Input } from '@/components/ui/input';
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
import { DiscussionChannels } from '@/components/community/DiscussionChannels';
import { CommunityLayout } from '@/components/community/CommunityLayout';
import { MobileHorizontalSidebar } from '@/components/community/MobileHorizontalSidebar';
import { SidebarUnanswered } from '@/components/community/sidebar/SidebarUnanswered';
import { SidebarHotDiscussions } from '@/components/community/sidebar/SidebarHotDiscussions';
import { SidebarPopularTags } from '@/components/community/sidebar/SidebarPopularTags';
import { DiscussionsFiltersDrawer } from '@/components/community/DiscussionsFiltersDrawer';
import { DiscussionChannelsDrawer } from '@/components/community/DiscussionChannelsDrawer';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { getDiscussions } from '@/api/discussions';
import type { DiscussionType, DiscussionStatus, DiscussionSortOption } from '@/types/discussion';

const PAGE_SIZE = 20;

export default function DiscussionsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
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
  const [showChannels, setShowChannels] = useState(false);
  const [typeFilter, setTypeFilter] = useState<DiscussionType | 'all'>(
    (searchParams.get('type') as DiscussionType) || 'all'
  );
  const [statusFilter] = useState<DiscussionStatus | undefined>(
    (searchParams.get('status') as DiscussionStatus) || undefined
  );
  const categorySlug = searchParams.get('channel');
  const tagFilter = searchParams.get('tag');
  const page = Number(searchParams.get('page')) || 1;

  // Query
  const { data, isLoading, isError } = useQuery({
    queryKey: [
      'discussions',
      page,
      PAGE_SIZE,
      sort,
      typeFilter,
      statusFilter,
      searchQuery,
      tagFilter,
      categorySlug,
      user?.id,
    ],
    queryFn: () =>
      getDiscussions({
        search: searchQuery || undefined,
        tags: tagFilter ? [tagFilter] : undefined,
        type: typeFilter === 'all' ? undefined : typeFilter,
        status: statusFilter,
        sort,
        page,
        limit: PAGE_SIZE,
      }),
    staleTime: 30_000,
    gcTime: 30 * 60 * 1000,
  });

  const discussions = data?.discussions ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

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

  // Left panel
  const leftPanel = (
    <DiscussionChannels
      activeCategorySlug={categorySlug}
      onCategorySelect={handleCategorySelect}
    />
  );

  // Sidebar blocks
  const sidebarBlocks = (
    <>
      <SidebarUnanswered />
      <SidebarHotDiscussions />
      <SidebarPopularTags
        tags={popularTags}
        selectedTags={tagFilter ? [tagFilter] : []}
        onTagClick={handleTagClick}
      />
    </>
  );

  const mobileSidebar = (
    <MobileHorizontalSidebar
      tags={popularTags}
      selectedTags={tagFilter ? [tagFilter] : []}
      onTagClick={handleTagClick}
    />
  );

  return (
    <CommunityLayout
      activeSection="discussions"
      leftPanel={leftPanel}
      sidebarBlocks={sidebarBlocks}
      mobileSidebar={mobileSidebar}
    >
      <div className="space-y-5">
        {/* Toolbar: channels drawer button + search + filter button + create */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {/* Channels drawer trigger (hidden on lg where left panel is visible) */}
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0 border-border/60 bg-surface-subtle lg:hidden"
              onClick={() => setShowChannels(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>

            {/* Search */}
            <form onSubmit={handleSearch} className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
              <Input
                type="text"
                placeholder={t('discussions.search.placeholder')}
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

            {/* New discussion */}
            {user && (
              <Button
                size="sm"
                className="h-10 gap-1.5 shrink-0"
                onClick={() => navigate('/community/discussions/create')}
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t('discussions.create')}</span>
              </Button>
            )}
          </div>

          {/* Active filters */}
          {(tagFilter || categorySlug || typeFilter !== 'all' || sort !== 'newest') && (
            <div className="flex items-center gap-2 flex-wrap">
              {typeFilter !== 'all' && (
                <Badge
                  variant="secondary"
                  className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 text-xs"
                  onClick={() => handleTypeChange('all')}
                >
                  {t(`discussions.filter.${typeFilter === 'question' ? 'questions' : typeFilter === 'poll' ? 'polls' : 'discussions'}`)} &times;
                </Badge>
              )}
              {sort !== 'newest' && (
                <Badge
                  variant="secondary"
                  className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 text-xs"
                  onClick={() => handleSortChange('newest')}
                >
                  {t(`discussions.sort.${sort}`)} &times;
                </Badge>
              )}
              {categorySlug && (
                <Badge
                  variant="secondary"
                  className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 text-xs"
                  onClick={() => handleCategorySelect(null)}
                >
                  #{categorySlug} &times;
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

        {/* Channels drawer (mobile/tablet) */}
        <DiscussionChannelsDrawer
          open={showChannels}
          onOpenChange={setShowChannels}
          activeCategorySlug={categorySlug}
          onCategorySelect={handleCategorySelect}
        />

        {/* Discussions feed */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card
                key={i}
                className="border border-border/60 bg-surface-subtle overflow-hidden"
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
          <Card className="border-destructive/50">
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
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('discussions.empty')}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t('discussions.emptyDescription')}
              </p>
              <Button variant="outline" onClick={handleClearFilters} className="mt-4">
                {t('discussions.clearFilters')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {discussions.map((discussion) => (
              <DiscussionCard key={discussion.id} discussion={discussion} />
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
      </div>
    </CommunityLayout>
  );
}
