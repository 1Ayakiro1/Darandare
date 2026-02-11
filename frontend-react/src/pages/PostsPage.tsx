/**
 * Posts Page — short-form community content feed.
 * 2-column layout matching the Articles page style.
 */
import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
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
import { PostCard } from '@/components/community/PostCard';
import { PostEditor } from '@/components/community/PostEditor';
import { CommunityLayout } from '@/components/community/CommunityLayout';
import { SidebarPopularPosts } from '@/components/community/sidebar/SidebarPopularPosts';
import { SidebarPopularTags } from '@/components/community/sidebar/SidebarPopularTags';
import { SidebarCommunityStats } from '@/components/community/sidebar/SidebarCommunityStats';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { getPosts } from '@/api/posts';
import { cn } from '@/lib/utils';
import type { PostSortOption } from '@/types/post';

const PAGE_SIZE = 20;

const SORT_OPTIONS: { value: PostSortOption; labelKey: string }[] = [
  { value: 'newest', labelKey: 'posts.sort.newest' },
  { value: 'popular', labelKey: 'posts.sort.popular' },
  { value: 'discussed', labelKey: 'posts.sort.discussed' },
];

export default function PostsPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  useDocumentTitle(t('posts.title'));

  // State
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState<PostSortOption>(
    (searchParams.get('sort') as PostSortOption) || 'newest'
  );
  const tagFilter = searchParams.get('tag');
  const page = Number(searchParams.get('page')) || 1;

  // Query
  const { data, isLoading, isError } = useQuery({
    queryKey: ['posts', page, PAGE_SIZE, sort, searchQuery, tagFilter, user?.id],
    queryFn: () =>
      getPosts({
        search: searchQuery || undefined,
        tags: tagFilter ? [tagFilter] : undefined,
        sort,
        page,
        limit: PAGE_SIZE,
      }),
    staleTime: 30_000,
    gcTime: 30 * 60 * 1000,
  });

  const posts = data?.posts ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Computed popular tags
  const popularTags = useMemo(() => {
    const tagMap = new Map<string, number>();
    posts.forEach((p) => p.tags?.forEach((tag) => tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1)));
    return Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [posts]);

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
    setSearchParams({});
  };

  const handlePostCreated = () => {
    queryClient.invalidateQueries({ queryKey: ['posts'] });
  };

  // Sidebar blocks
  const sidebarBlocks = (
    <>
      <SidebarPopularPosts />
      <SidebarPopularTags
        tags={popularTags}
        selectedTags={tagFilter ? [tagFilter] : []}
        onTagClick={handleTagClick}
      />
      <SidebarCommunityStats />
    </>
  );

  return (
    <CommunityLayout activeSection="posts" sidebarBlocks={sidebarBlocks}>
      <div className="space-y-5">
        {/* Post editor */}
        {user && <PostEditor onPostCreated={handlePostCreated} />}

        {/* Toolbar */}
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

            {/* Sort buttons */}
            <div className="flex items-center border border-border/60 bg-surface-subtle rounded-[var(--radius-sm)] h-10 overflow-hidden shrink-0">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={cn(
                    'h-10 px-3 text-xs font-medium transition-colors hover:bg-surface-hover',
                    sort === opt.value && 'bg-surface-hover text-primary'
                  )}
                  onClick={() => handleSortChange(opt.value)}
                >
                  {t(opt.labelKey)}
                </button>
              ))}
            </div>
          </div>

          {/* Active filters */}
          {tagFilter && (
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="secondary"
                className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 text-xs"
                onClick={() => handleTagClick(tagFilter)}
              >
                #{tagFilter} &times;
              </Badge>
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

        {/* Posts feed */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="border border-border/60 bg-surface-subtle overflow-hidden">
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="space-y-1">
                      <Skeleton className="h-3.5 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-14 rounded-[var(--radius-sm)]" />
                    <Skeleton className="h-6 w-14 rounded-[var(--radius-sm)]" />
                  </div>
                </div>
              </Card>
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
              <PostCard key={post.id} post={post} />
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
      </div>
    </CommunityLayout>
  );
}
