/**
 * Catalog of blogs (Phase 2: search, hub filter, sort).
 * Hub and sort filters live in a drawer (same pattern as Filters on Home / Posts).
 */
import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { MagnifyingGlass, Plus, SlidersHorizontal } from '@phosphor-icons/react';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { useAppShell } from '@/components/app-shell';
import { getBlogs } from '@/api/blogs';
import { getHubGroupsWithHubs } from '@/api/hubs';
import { DEFAULT_STALE_TIME, LONG_GC_TIME, queryKeys } from '@/lib/queryConstants';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PostsCatalogFiltersDrawer } from '@/components/community/PostsCatalogFiltersDrawer';
import { BlogCatalogCard } from '@/components/community/BlogCatalogCard';
import type { BlogsQueryParams } from '@/types/blog';
import { useRealmSlugOrDefault, useRealmId, useCommunityBasePath } from '@/hooks/useRealm';

const CATALOG_PAGE_SIZE = 24;

export default function PostsCatalogPage() {
  const { t } = useTranslation();
  const tRef = useRef(t);
  tRef.current = t;
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const communityBase = useCommunityBasePath();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const { setRightActions } = useAppShell();

  const searchQuery = searchParams.get('q') ?? '';
  const hubIds = useMemo(
    () => searchParams.getAll('hub').filter(Boolean),
    [searchParams]
  );
  const sort = (searchParams.get('sort') as BlogsQueryParams['sort']) ?? 'newest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') ?? '');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setSearchInput(searchParams.get('q') ?? '');
  }, [searchParams]);

  // TopBar: create blog (when user) + filter button (same style as Lenta/Posts)
  useEffect(() => {
    const rightNode = (
      <div className="flex items-center gap-0.5">
        {user && (
          <button
            type="button"
            onClick={() => navigate(`${communityBase}/blogs/create`)}
            className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            aria-label={tRef.current('createBlog.title')}
            title={tRef.current('createBlog.title')}
          >
            <Plus className="h-5 w-5" weight="bold" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowFilters(true)}
          className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          aria-label={tRef.current('home.filters.title')}
        >
          <SlidersHorizontal className="h-5 w-5" />
        </button>
      </div>
    );
    setRightActions(rightNode);
    return () => setRightActions(null);
  }, [setRightActions, user, navigate, communityBase]);

  useDocumentTitle(t('appShell.secondPanel.posts.catalog'));

  const { data: hubGroups = [] } = useQuery({
    queryKey: queryKeys.hubGroupsWithHubs(realmSlug),
    queryFn: () => getHubGroupsWithHubs(realmId),
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const allHubs = useMemo(() => hubGroups.flatMap((g) => g.hubs ?? []), [hubGroups]);

  const { data, isLoading, isError } = useQuery({
    queryKey: queryKeys.blogsCatalog(realmSlug, searchQuery, hubIds, sort, page),
    queryFn: () =>
      getBlogs({
        search: searchQuery || undefined,
        hubIds: hubIds.length > 0 ? hubIds : undefined,
        realmId: realmId ?? undefined,
        sort,
        page,
        limit: CATALOG_PAGE_SIZE,
      }),
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
    // Refetch on every mount so that after creating a blog the list is fresh without toggling filters
    refetchOnMount: 'always',
  });

  const blogs = data?.blogs ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / CATALOG_PAGE_SIZE);

  const setFilter = (updates: { q?: string; hubIds?: string[]; sort?: string; page?: number }) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (updates.q !== undefined) {
        if (updates.q) next.set('q', updates.q);
        else next.delete('q');
      }
      if (updates.hubIds !== undefined) {
        next.delete('hub');
        updates.hubIds.forEach((id) => next.append('hub', id));
      }
      if (updates.sort !== undefined) {
        if (updates.sort) next.set('sort', updates.sort);
        else next.delete('sort');
      }
      if (updates.page !== undefined) {
        if (updates.page > 1) next.set('page', String(updates.page));
        else next.delete('page');
      }
      return next;
    });
  };

  useEffect(() => {
    const t = setTimeout(() => {
      const q = searchInput.trim();
      if (q !== searchQuery) setFilter({ q: q || undefined, page: 1 });
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput, searchQuery]);

  if (isLoading) {
    return (
      <main id="main" className="container py-6 px-4 sm:px-6">
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 rounded-[var(--radius-md)] bg-muted/50 animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main id="main" className="container py-6 px-4 sm:px-6">
        <Card className="border-0 shadow-none bg-surface-subtle">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
            <p className="text-lg font-medium">{t('common.error')}</p>
            <Button variant="outline" onClick={() => navigate(`${communityBase}/posts`)} className="mt-4">
              {t('common.back')}
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main
      id="main"
      className="container py-6 px-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative w-full max-w-xs">
          <MagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            size={16}
            aria-hidden
          />
          <Input
            type="search"
            placeholder={t('common.search')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-10 w-full rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none pl-9 text-sm placeholder:text-muted-foreground focus-visible:bg-background transition-colors"
          />
        </div>
      </div>

      <PostsCatalogFiltersDrawer
        open={showFilters}
        onOpenChange={setShowFilters}
        hubIds={hubIds}
        sort={sort}
        hubGroups={hubGroups}
        onApply={({ hubIds: nextHubIds, sort: newSort }) => setFilter({ hubIds: nextHubIds, sort: newSort, page: 1 })}
        onClear={() => setFilter({ hubIds: [], sort: 'newest', page: 1 })}
      />

      {blogs.length === 0 ? (
        <Card className="border-0 shadow-none bg-surface-subtle">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
            <p className="text-lg font-medium">
              {searchQuery || hubIds.length > 0 ? t('posts.catalogNoResults') : t('posts.catalogComingSoon')}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{t('posts.catalogEmptyDescription')}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <ul
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 list-none p-0 m-0"
            role="list"
          >
            {blogs.map((blog) => (
              <li key={blog.id} className="min-w-0">
                <BlogCatalogCard blog={blog} to={`${communityBase}/blogs/${blog.slug}`} className="h-full" />
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setFilter({ page: page - 1 })}
                className="min-w-[44px]"
              >
                {t('common.previous')}
              </Button>
              <span className="flex items-center text-sm text-muted-foreground px-2">
                {t('common.pageOf').replace('{current}', String(page)).replace('{total}', String(totalPages))}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setFilter({ page: page + 1 })}
                className="min-w-[44px]"
              >
                {t('common.next')}
              </Button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
