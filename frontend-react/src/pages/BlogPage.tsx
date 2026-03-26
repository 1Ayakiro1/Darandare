/**
 * Blog page: TopBar shows blog name + subscribers and left actions (search, info, menu).
 * Main area: feed of posts. Fixed bottom bar: Subscribe / Unsubscribe, and for owner: Manage, Publish.
 */
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router';
import { useCommunityBasePath, useRealmId, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MagnifyingGlass, DotsThreeVertical } from '@phosphor-icons/react';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useHideBarOnScrollDown } from '@/hooks/useHideBarOnScrollDown';
import { EDITOR_MOBILE_BREAKPOINT } from '@/lib/constants';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { useCommandPaletteStore } from '@/stores/commandPaletteStore';
import { getBlogBySlug, subscribeToBlog, unsubscribeFromBlog, isSubscribedToBlog, getBlogUsers, getBlogBanInfo } from '@/api/blogs';
import { logger } from '@/lib/logger';
import { getPosts, getPost } from '@/api/posts';
import type { Post } from '@/types/post';
import { queryKeys, DEFAULT_STALE_TIME, LONG_GC_TIME } from '@/lib/queryConstants';
import { cn } from '@/lib/utils';
import { ShieldWarning } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PostCard } from '@/components/community/PostCard';
import { PostCardSkeleton } from '@/components/skeletons/PostCardSkeleton';
import { BlogPostEditor } from '@/components/community/BlogPostEditor';
import { BlogManageSheet } from '@/components/community/BlogManageSheet';
import { BlogUserManageSheet } from '@/components/community/BlogUserManageSheet';
import { SharePanel } from '@/components/community/SharePanel';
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
import { useAdminRole } from '@/hooks/useAdminRole';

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
  const [editPost, setEditPost] = useState<Post | null>(null);
  const [showManageSheet, setShowManageSheet] = useState(false);
  const [showUserManageSheet, setShowUserManageSheet] = useState(false);
  const [showSharePanel, setShowSharePanel] = useState(false);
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
    const state = location.state as { openPostEditor?: boolean; editPostId?: string } | null;
    if (state?.openPostEditor && blog) {
      setShowPostEditor(true);
      setEditPost(null);
      navigate(communityBase + '/blogs/' + (slug ?? ''), { replace: true, state: {} });
    }
  }, [location.state, blog, navigate, communityBase, slug]);

  // Open post editor in edit mode when navigated from PostCard "Edit" (state.editPostId)
  useEffect(() => {
    const state = location.state as { openPostEditor?: boolean; editPostId?: string } | null;
    const editPostId = state?.editPostId;
    if (!editPostId || !blog) return;
    let cancelled = false;
    queryClient
      .fetchQuery({ queryKey: queryKeys.post(editPostId, realmSlug), queryFn: () => getPost(editPostId) })
      .then((post) => {
        if (cancelled) return;
        if (post.blog_id === blog.id) {
          setEditPost(post);
          setShowPostEditor(true);
        }
        navigate(communityBase + '/blogs/' + (slug ?? ''), { replace: true, state: {} });
      })
      .catch(() => {
        if (!cancelled) navigate(communityBase + '/blogs/' + (slug ?? ''), { replace: true, state: {} });
      });
    return () => { cancelled = true; };
  }, [location.state?.editPostId, blog?.id, communityBase, navigate, queryClient, realmSlug, slug]);

  // Only the blog owner can publish posts. Editor publishing is not yet implemented.
  const isOwner = !!(user && blog && blog.owner_id === user.uuid);
  const canPublish = isOwner;
  const { isAdmin: isGlobalAdmin } = useAdminRole();

  const subscribedQuery = useQuery({
    queryKey: ['blog-subscribed', blog?.id],
    queryFn: () => (blog ? isSubscribedToBlog(blog.id) : Promise.resolve(false)),
    enabled: !!blog && !!user,
    staleTime: 60 * 1000,
  });

  const isMobile = useMediaQuery(EDITOR_MOBILE_BREAKPOINT);
  const hasBottomBar = useMediaQuery('(max-width: 1023px)');
  const stickyBarVisible = useHideBarOnScrollDown({ enabled: isMobile, respectReducedMotion: true });

  const isSubscribed = subscribedQuery.data ?? false;

  const usersQuery = useQuery({
    queryKey: ['blog-users', blog?.id],
    queryFn: () => (blog ? getBlogUsers(blog.id) : Promise.resolve([])),
    enabled: !!blog?.id,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const blogUsers = usersQuery.data ?? [];

  // Check ban status
  const banQuery = useQuery({
    queryKey: ['blog-ban-status', blog?.id, user?.uuid],
    queryFn: () => (blog && user && user.uuid ? getBlogBanInfo(blog.id, user.uuid) : Promise.resolve(null)),
    enabled: !!blog?.id && !!user?.uuid,
    staleTime: DEFAULT_STALE_TIME,
  });
  
  const banInfo = banQuery.data;
  const isBanned = !!banInfo;

  const handleShareBlog = useCallback(() => {
    setShowSharePanel(true);
  }, []);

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
      queryClient.invalidateQueries({ queryKey: ['blog-users', blog.id] });
      toast.success(t('blog.subscribe'));
    } catch (e: any) {
      logger.error('Subscribe error:', e);
      if (e.message === 'This blog requires approval to join') {
        toast.info(t('blog.requiresApproval') || 'Для вступления в этот блог требуется одобрение');
      } else if (e.message === 'Subscriptions are disabled for this blog') {
        toast.error(t('blog.subscriptionsDisabled') || 'Подписки отключены для этого блога');
      } else {
        toast.error(t('blog.failedToSubscribe'));
      }
    }
  }, [blog, user, queryClient, realmSlug, t]);

  const handleUnsubscribe = useCallback(async () => {
    if (!blog || !user) return;
    try {
      await unsubscribeFromBlog(blog.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogsPrefix() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogs(realmSlug) });
      queryClient.invalidateQueries({ queryKey: ['blog-subscribed', blog.id] });
      queryClient.invalidateQueries({ queryKey: ['blog-users', blog.id] });
      toast.success(t('blog.unsubscribe'));
    } catch (e: any) {
      logger.error('Unsubscribe error:', e);
      toast.error(t('blog.failedToUnsubscribe'));
    }
  }, [blog, user, queryClient, realmSlug, t]);

  const handleToggleNotifications = useCallback(() => {
    // TODO: Implement notifications toggle
  }, []);

  const handleInvite = useCallback(() => {
    // TODO: Implement invite functionality
  }, []);

  // TopBar: blog name + subscribers; right actions: search, (panel toggle in TopBar when rightPanelContent set), menu. Right panel content: channel info.
  useEffect(() => {
    if (!blog) {
      setCustomTitle(null);
      setRightActions(null);
      setRightPanelContent(null);
      setRightPanelOpen(false);
      return;
    }

    if (isBanned) {
      setCustomTitle(
        <div className="flex flex-col justify-center gap-0.5 min-w-0 py-0.5">
          <span className="truncate text-sm font-medium text-foreground text-destructive">
            {t('banned.title') || 'Доступ ограничен'}
          </span>
        </div>
      );
      setRightPanelContent(null);
      setRightActions(null);
      return () => {
        setCustomTitle(null);
        setRightActions(null);
        setRightPanelContent(null);
        setRightPanelOpen(false);
      };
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
          isAdmin={!!isGlobalAdmin}
          isSubscribed={isSubscribed}
          posts={posts}
          users={blogUsers}
          onSubscribe={handleSubscribe}
          onUnsubscribe={handleUnsubscribe}
          onReport={() => blog && setReportTarget({ type: 'blog', id: blog.id, label: blog.name })}
          onReportUser={(userId, username) => setReportTarget({ type: 'user', id: userId, label: username })}
          onOpenSettings={(isOwner || isGlobalAdmin) ? () => setShowManageSheet(true) : undefined}
          onOpenManage={() => setShowUserManageSheet(true)}
          onOpenManageFromPanel={() => {
            setRightPanelOpen(false);
            setShowUserManageSheet(true);
          }}
          onToggleNotifications={handleToggleNotifications}
        />
      </div>
    );
    setRightActions(
      <div className="flex items-center gap-0.5">
        {!hasBottomBar && (
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            aria-label={t('common.search')}
            title={t('common.search')}
          >
            <MagnifyingGlass size={20} aria-hidden />
          </button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
              aria-label={t('common.moreOptions')}
              title={t('common.moreOptions')}
            >
              <DotsThreeVertical size={20} aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                handleShareBlog();
              }}
              className="gap-2"
            >
              {t('common.share') || 'Поделиться'}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                const blogPath = realmSlug ? `/${realmSlug}/community/blogs/${blog.slug}` : `/community/blogs/${blog.slug}`;
                const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}${blogPath}` : blogPath;
                navigator.clipboard?.writeText(currentUrl).then(() => {
                  toast.success(t('blog.copyLink') || 'Ссылка скопирована');
                }).catch(() => {
                  toast.error(t('common.error') || 'Ошибка');
                });
              }}
              className="gap-2"
            >
              {t('blog.copyLink') || 'Скопировать ссылку'}
            </DropdownMenuItem>
            {user && !isOwner && (
              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  if (blog) {
                    setReportTarget({ type: 'blog', id: blog.id, label: blog.name });
                  }
                }}
                className="gap-2 text-destructive focus:text-destructive"
              >
                {t('blog.report') || 'Пожаловаться'}
              </DropdownMenuItem>
            )}
            {(isOwner || canPublish) && <DropdownMenuSeparator />}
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
  }, [blog, realmSlug, t, setCustomTitle, setRightActions, setRightPanelContent, setRightPanelOpen, setCommandPaletteOpen, hasBottomBar, isOwner, canPublish, isSubscribed, handleSubscribe, handleUnsubscribe, handleToggleNotifications, handleInvite, blogUsers, isBanned]);

  const handlePostCreated = () => {
    setShowPostEditor(false);
    setEditPost(null);
    queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(blog?.id ?? '') });
    queryClient.invalidateQueries({ queryKey: queryKeys.postsPrefix() });
  };

  if (blogQuery.isLoading || (slug && !blog && !blogQuery.isError)) {
    return (
      <main className="container py-6 px-4 sm:px-6">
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
      <main className="container py-6 px-4 sm:px-6">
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

  if (isBanned && !isOwner && !isGlobalAdmin && !banQuery.isLoading) {
    return (
      <main className="flex min-h-[calc(100vh-var(--topbar-height))] flex-col items-center justify-center p-4">
        <Card className="max-w-md w-full border-destructive/20 bg-destructive/5 shadow-sm">
          <CardContent className="pt-10 pb-10 text-center space-y-6">
            <div className="flex justify-center">
              <div className="rounded-full bg-destructive/10 p-5 ring-1 ring-destructive/20">
                <ShieldWarning size={48} className="text-destructive" weight="duotone" />
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {t('banned.title') || 'Доступ ограничен'}
              </h1>
              <p className="text-sm text-muted-foreground px-4">
                {t('blog.bannedDescription') || 'Вам был ограничен доступ к этому блогу его администрацией.'}
              </p>
            </div>

            {banInfo && (
              <div className="space-y-4 text-left bg-background/50 rounded-xl p-5 border border-border/50 backdrop-blur-sm mx-2">
                {banInfo.reason && (
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      {t('banned.reason') || 'Причина блокировки'}
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">{banInfo.reason}</p>
                  </div>
                )}
                <div className="flex items-center justify-between pt-1">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('banned.duration') || 'Срок ограничения'}
                  </p>
                  {banInfo.expires_at ? (
                    <Badge variant="secondary" className="text-xs font-medium bg-background">
                      {t('banned.until') || 'До'} {new Date(banInfo.expires_at).toLocaleDateString()}{' '}
                      {new Date(banInfo.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="text-xs font-medium">
                      {t('admin.users.permanent') || 'Навсегда'}
                    </Badge>
                  )}
                </div>
              </div>
            )}

            <div className="pt-4">
              <Button
                variant="default"
                className="w-full sm:w-auto min-w-[200px]"
                onClick={() => navigate(`${communityBase}/posts`)}
              >
                {t('common.back') || 'Вернуться назад'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-full flex-col">
      <div className="container min-h-0 flex-1 space-y-6 py-6 px-4 sm:px-6">
        {/* Manage blog (owner or admin); Publish via TopBar menu */}
        {(isOwner || isGlobalAdmin) && blog && (
          <BlogManageSheet
            blogId={blog.id}
            blog={blog}
            open={showManageSheet}
            onOpenChange={setShowManageSheet}
            onDeleted={() => navigate(`${communityBase}/posts`)}
            onUpdated={() => {
              queryClient.invalidateQueries({ queryKey: queryKeys.blogBySlug(realmSlug, blog.slug) });
            }}
          />
        )}

        {/* Manage users (owner or admin) */}
        {(isOwner || isGlobalAdmin) && blog && (
          <BlogUserManageSheet
            blog={blog}
            open={showUserManageSheet}
            onOpenChange={setShowUserManageSheet}
            isOwner={isOwner}
            isAdmin={isGlobalAdmin}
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

        {/* Post editor (owner only) */}
        {canPublish && showPostEditor && (
          <BlogPostEditor
            blogId={blog.id}
            post={editPost}
            onSuccess={handlePostCreated}
            onCancel={() => { setShowPostEditor(false); setEditPost(null); }}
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

      {/* Sticky bar: вынесена из контейнера с padding, чтобы не обрезаться в #app-shell-scroll; на мобилках — hide-on-scroll как на CreateArticlePage */}
      {user && !isOwner && !isSubscribed && (
        <div
          aria-hidden={isMobile && !stickyBarVisible}
          className={cn(
            'sticky bottom-0 z-10 w-full shrink-0 mt-6 border-t border-border/50 bg-background/95 backdrop-blur shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.25)]',
            'transition-transform duration-200 ease-out motion-reduce:transition-none',
            isMobile && !stickyBarVisible && 'translate-y-full'
          )}
        >
          <div className="container flex justify-center py-3 px-4 sm:px-6">
            <Button
              variant="ghost"
              size="sm"
              className="min-h-[44px] min-w-[44px] gap-2 rounded-[var(--radius-sm)] bg-primary/5 text-primary font-semibold border border-transparent hover:bg-primary/10 hover:text-primary focus-visible:ring-primary/40 uppercase tracking-wide"
              onClick={isSubscribed ? handleUnsubscribe : handleSubscribe}
              disabled={subscribedQuery.isFetching}
            >
              {isSubscribed ? t('channel.unsubscribe') : t('channel.subscribe')}
            </Button>
          </div>
        </div>
      )}

      {/* Share Panel */}
      {blog && (
        <SharePanel
          open={showSharePanel}
          onOpenChange={setShowSharePanel}
          url={typeof window !== 'undefined' ? `${window.location.origin}${realmSlug ? `/${realmSlug}/community/blogs/${blog.slug}` : `/community/blogs/${blog.slug}`}` : `${realmSlug ? `/${realmSlug}/community/blogs/${blog.slug}` : `/community/blogs/${blog.slug}`}`}
          title={blog.name}
        />
      )}

    </main>
  );
}
