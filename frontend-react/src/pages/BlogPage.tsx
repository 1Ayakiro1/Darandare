/**
 * Blog page: TopBar shows blog name + subscribers and left actions (search, info, menu).
 * Main area: feed of posts. Fixed bottom bar: Subscribe / Unsubscribe, and for owner: Manage, Publish.
 */
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router';
import { useCommunityBasePath, useRealmId, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, MoreVertical } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { useCommandPaletteStore } from '@/stores/commandPaletteStore';
import { getBlogBySlug, subscribeToBlog, unsubscribeFromBlog, isSubscribedToBlog } from '@/api/blogs';
import { getPosts } from '@/api/posts';
import { queryKeys, DEFAULT_STALE_TIME, LONG_GC_TIME } from '@/lib/queryConstants';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PostCard } from '@/components/community/PostCard';
import { PostCardSkeleton } from '@/components/skeletons/PostCardSkeleton';
import { BlogPostEditor } from '@/components/community/BlogPostEditor';
import { BlogManageSheet } from '@/components/community/BlogManageSheet';
import { BlogInfoContent } from '@/components/community/BlogInfoContent';
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { useAppShell } from '@/components/app-shell';
import { toast } from 'sonner';

const PAGE_SIZE = 20;

export default function BlogPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const communityBase = useCommunityBasePath();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const {
    setCustomTitle,
    setRightActions,
    setRightPanelContent,
    setRightPanelOpen,
  } = useAppShell();

  const [page, setPage] = useState(1);
  const [showPostEditor, setShowPostEditor] = useState(false);
  const [showManageSheet, setShowManageSheet] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);
  const setCommandPaletteOpen = useCommandPaletteStore((s) => s.setOpen);

  const blogQuery = useQuery({
    queryKey: queryKeys.blogBySlug(realmSlug, slug!),
    queryFn: () => getBlogBySlug(slug!, { realmId: realmId ?? undefined }),
    enabled: !!slug,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const blog = blogQuery.data ?? null;

  // Open post editor when navigated from Create post flow (FAB → Create post → choose blog)
  useEffect(() => {
    const state = location.state as { openPostEditor?: boolean } | null;
    if (state?.openPostEditor && blog) {
      setShowPostEditor(true);
      navigate(communityBase + '/blogs/' + (slug ?? ''), { replace: true, state: {} });
    }
  }, [location.state, blog, navigate, communityBase, slug]);

  // Only the blog owner can publish posts. Editor publishing is not yet implemented.
  const isOwner = !!(user && blog && blog.owner_id === user.id);
  const canPublish = isOwner;

  const subscribedQuery = useQuery({
    queryKey: ['blog-subscribed', blog?.id],
    queryFn: () => (blog ? isSubscribedToBlog(blog.id) : Promise.resolve(false)),
    enabled: !!blog && !!user,
    staleTime: 60 * 1000,
  });

  const isSubscribed = subscribedQuery.data ?? false;

  const postsQuery = useQuery({
    queryKey: [...queryKeys.postsBlog(blog?.id ?? ''), page, realmSlug],
    queryFn: () =>
      getPosts({
        blogId: blog!.id,
        realmId: realmId ?? undefined,
        page,
        limit: PAGE_SIZE,
      }),
    enabled: !!blog?.id,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const posts = postsQuery.data?.posts ?? [];
  const total = postsQuery.data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  useDocumentTitle(blog ? blog.name : t('appShell.title.blog'));

  const handleSubscribe = useCallback(async () => {
    if (!blog || !user) return;
    try {
      await subscribeToBlog(blog.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogsPrefix() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogs(realmSlug) });
      queryClient.invalidateQueries({ queryKey: ['blog-subscribed', blog.id] });
      toast.success(t('blog.subscribe'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to subscribe');
    }
  }, [blog, user, queryClient, realmSlug, t]);

  const handleUnsubscribe = useCallback(async () => {
    if (!blog || !user) return;
    try {
      await unsubscribeFromBlog(blog.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogsPrefix() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogs(realmSlug) });
      queryClient.invalidateQueries({ queryKey: ['blog-subscribed', blog.id] });
      toast.success(t('blog.unsubscribe'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to unsubscribe');
    }
  }, [blog, user, queryClient, realmSlug, t]);

  // TopBar: blog name + subscribers; right actions: search, (panel toggle in TopBar when rightPanelContent set), menu. Right panel content: channel info.
  useEffect(() => {
    if (!blog) {
      setCustomTitle(null);
      setRightActions(null);
      setRightPanelContent(null);
      setRightPanelOpen(false);
      return;
    }
    const subs = blog.subscribers_count ?? 0;
    setCustomTitle(
      <div className="flex flex-col justify-center gap-0.5 min-w-0 py-0.5">
        <span className="truncate text-sm font-medium text-foreground">
          {blog.name}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {subs.toLocaleString()} {t('blog.subscribers')}
        </span>
      </div>
    );
    setRightPanelContent(
      <div className="space-y-3 p-3 pt-4">
        <BlogInfoContent
          blog={blog}
          realmSlug={realmSlug}
          isOwner={!!isOwner}
          isSubscribed={isSubscribed}
          onSubscribe={handleSubscribe}
          onUnsubscribe={handleUnsubscribe}
          onReport={() => blog && setReportTarget({ type: 'blog', id: blog.id, label: blog.name })}
          onOpenManage={() => setShowManageSheet(true)}
          onOpenManageFromPanel={() => {
            setRightPanelOpen(false);
            setShowManageSheet(true);
          }}
        />
      </div>
    );
    setRightActions(
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          aria-label={t('common.search')}
          title={t('common.search')}
        >
          <Search className="h-5 w-5" aria-hidden />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
              aria-label={t('common.moreOptions')}
              title={t('common.moreOptions')}
            >
              <MoreVertical className="h-5 w-5" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {isOwner && (
              <DropdownMenuItem onClick={() => { setShowManageSheet(true); }}>
                {t('blog.manage')}
              </DropdownMenuItem>
            )}
            {canPublish && (
              <DropdownMenuItem onClick={() => setShowPostEditor(true)}>
                {t('blog.publish')}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
    return () => {
      setCustomTitle(null);
      setRightActions(null);
      setRightPanelContent(null);
      setRightPanelOpen(false);
    };
  }, [blog, realmSlug, t, setCustomTitle, setRightActions, setRightPanelContent, setRightPanelOpen, setCommandPaletteOpen, isOwner, canPublish, isSubscribed, handleSubscribe, handleUnsubscribe]);

  const handlePostCreated = () => {
    setShowPostEditor(false);
    queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(blog?.id ?? '') });
  };

  if (blogQuery.isLoading || (slug && !blog && !blogQuery.isError)) {
    return (
      <main id="main" className="container py-6 px-4 sm:px-6">
        <Card className="border-0 shadow-none bg-surface-subtle rounded-[var(--radius-md)]">
          <CardContent className="p-6">
            <div className="h-20 rounded-[var(--radius-md)] bg-muted/50 animate-pulse" />
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-[var(--radius-md)] bg-muted/50 animate-pulse" />
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (blogQuery.isError || !blog) {
    return (
      <main id="main" className="container py-6 px-4 sm:px-6">
        <Card className="border-0 shadow-none bg-surface-subtle">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
            <p className="text-lg font-medium">{t('common.error')}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t('blog.notFound')}</p>
            <Button variant="outline" onClick={() => navigate(`${communityBase}/posts`)} className="mt-4 min-w-[44px]">
              {t('common.back')}
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main id="main" className="container flex min-h-full flex-col py-6 px-4 sm:px-6">
      <div className="min-h-0 flex-1 space-y-6">
        {/* Manage blog (owner only); Publish via TopBar menu */}
        {isOwner && blog && (
          <BlogManageSheet
            blogId={blog.id}
            open={showManageSheet}
            onOpenChange={setShowManageSheet}
            onDeleted={() => navigate(`${communityBase}/posts`)}
          />
        )}

        {reportTarget && (
          <ReportDialog
            open={!!reportTarget}
            onOpenChange={(open) => { if (!open) setReportTarget(null); }}
            targetType={reportTarget.type}
            targetId={reportTarget.id}
            targetLabel={reportTarget.label}
          />
        )}

        {/* Post editor (owner or editor) */}
        {canPublish && showPostEditor && (
          <BlogPostEditor
            blogId={blog.id}
            onSuccess={handlePostCreated}
            onCancel={() => setShowPostEditor(false)}
          />
        )}

        {/* Posts feed */}
        {postsQuery.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <PostCardSkeleton key={i} />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <Card className="border-0 shadow-none bg-surface-subtle">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('blog.noPosts')}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t('blog.noPostsDescription')}</p>
              {canPublish && (
                <Button className="mt-4 min-w-[44px]" onClick={() => setShowPostEditor(true)}>
                  {t('blog.publish')}
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isFromSubscribedBlog={isSubscribed}
                onReport={(target) => setReportTarget(target)}
                onDeleted={() => {
                  queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(blog!.id) });
                  queryClient.invalidateQueries({ queryKey: queryKeys.postsPrefix() });
                }}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              {page > 1 && (
                <PaginationItem>
                  <PaginationPrevious onClick={() => setPage((p) => p - 1)} />
                </PaginationItem>
              )}
              {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                const p = i + 1;
                return (
                  <PaginationItem key={p}>
                    <PaginationLink isActive={p === page} onClick={() => setPage(p)}>
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}
              {page < totalPages && (
                <PaginationItem>
                  <PaginationNext onClick={() => setPage((p) => p + 1)} />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        )}
      </div>

      {/* Sticky bar full width of main (-mx breaks out of container padding); -mb compensates for extra scroll space at end */}
      {user && !isOwner && !isSubscribed && (
        <div
          className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-shrink-0 items-center justify-center border-t border-border/50 bg-background/95 backdrop-blur -mb-16 sm:-mb-8 sm:-mx-6 px-4 sm:px-6"
        >
          <div className="flex w-full items-center justify-center py-3">
            <Button
              variant={isSubscribed ? 'outline' : 'default'}
              size="sm"
              className="min-h-[44px] min-w-[44px] uppercase tracking-wide font-medium"
              onClick={isSubscribed ? handleUnsubscribe : handleSubscribe}
              disabled={subscribedQuery.isFetching}
            >
              {isSubscribed ? t('channel.unsubscribe') : t('channel.subscribe')}
            </Button>
          </div>
        </div>
      )}

    </main>
  );
}
