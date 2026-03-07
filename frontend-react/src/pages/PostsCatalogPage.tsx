/**
 * Catalog of blogs (Phase 2: search, hub filter, sort).
 * Hub and sort filters live in a drawer (same pattern as Filters on Home / Posts).
 */
import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { SlidersHorizontal } from '@phosphor-icons/react';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { useAppShell } from '@/components/app-shell';
import { getBlogs } from '@/api/blogs';
import { getHubGroupsWithHubs } from '@/api/hubs';
import { getHubDisplayName } from '@/lib/hub-i18n';
import { DEFAULT_STALE_TIME, LONG_GC_TIME, queryKeys } from '@/lib/queryConstants';
import { getR2ImageSrc } from '@/lib/r2-url-helper';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { PostsCatalogFiltersDrawer } from '@/components/community/PostsCatalogFiltersDrawer';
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

  // TopBar: filter button (same pattern as HomePage / PostsPage)
  useEffect(() => {
    const rightNode = (
      <button
        type="button"
        onClick={() => setShowFilters(true)}
        className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        aria-label={tRef.current('home.filters.title')}
      >
        <SlidersHorizontal className="h-5 w-5" />
      </button>
    );
    setRightActions(rightNode);
    return () => setRightActions(null);
  }, [setRightActions]);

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
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h1 className="text-xl font-semibold">{t('appShell.secondPanel.posts.catalog')}</h1>
        {user && (
          <Button variant="default" onClick={() => navigate(`${communityBase}/blogs/create`)} className="min-w-[44px]">
            {t('createBlog.title')}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Input
          type="search"
          placeholder={t('common.search')}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="max-w-xs border-border/60 rounded-[var(--radius-md)]"
        />
        <Button
          variant="outline"
          onClick={() => setShowFilters(true)}
          className="h-10 min-w-[44px] border-border/60 rounded-[var(--radius-md)] justify-between gap-2 px-3 w-[200px] sm:w-[220px]"
        >
          <span className="truncate text-left">
            {hubIds.length === 0
              ? t('posts.catalogAllHubs')
              : hubIds.length === 1
                ? getHubDisplayName(allHubs.find((h) => h.id === hubIds[0]) ?? { id: hubIds[0], name: hubIds[0], slug: '' }, t)
                : t('posts.catalogHubsCount', { count: hubIds.length })}
          </span>
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Button>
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
          <ul className="space-y-2">
            {blogs.map((blog) => {
              const initial = blog.name?.[0]?.toUpperCase() ?? '?';
              return (
                <li key={blog.id}>
                  <button
                    type="button"
                    className="w-full flex items-center gap-3 rounded-[var(--radius-md)] min-h-[44px] px-3 py-2 text-left transition-colors hover:bg-surface-hover border border-border/60 bg-surface-subtle focus-visible:ring-2 focus-visible:ring-accent"
                    onClick={() => navigate(`${communityBase}/blogs/${blog.slug}`)}
                  >
                    <Avatar className="h-10 w-10 shrink-0 rounded-[var(--radius-md)]">
                      <AvatarImage src={getR2ImageSrc(blog.avatar_url ?? '') ?? undefined} alt={blog.name} />
                      <AvatarFallback className="rounded-[var(--radius-md)]">{initial}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium truncate">{blog.name}</span>
                    {blog.subscribers_count != null && (
                      <span className="text-sm text-muted-foreground ml-auto shrink-0">
                        {blog.subscribers_count} {t('blog.subscribers')}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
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
