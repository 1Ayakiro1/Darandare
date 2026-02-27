/**
 * Channel page: TopBar shows channel name + subscribers and left actions (search, info, menu).
 * Main area: feed of posts. Fixed bottom bar: Subscribe / Unsubscribe, and for owner: Manage, Publish.
 */
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, MoreVertical } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { useCommandPaletteStore } from '@/stores/commandPaletteStore';
import { getChannelBySlug, subscribeToChannel, unsubscribeFromChannel, isSubscribedToChannel, isChannelOwnerOrEditor } from '@/api/channels';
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
import { ChannelPostEditor } from '@/components/community/ChannelPostEditor';
import { ChannelManageSheet } from '@/components/community/ChannelManageSheet';
import { ChannelInfoContent } from '@/components/community/ChannelInfoContent';
import { ReportDialog } from '@/components/ReportDialog';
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

export default function ChannelPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const {
    insideAppShell,
    setCustomTitle,
    setRightActions,
    setRightPanelContent,
    setRightPanelOpen,
  } = useAppShell();

  const [page, setPage] = useState(1);
  const [showPostEditor, setShowPostEditor] = useState(false);
  const [showManageSheet, setShowManageSheet] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const setCommandPaletteOpen = useCommandPaletteStore((s) => s.setOpen);

  const channelQuery = useQuery({
    queryKey: queryKeys.channelBySlug(slug!),
    queryFn: () => getChannelBySlug(slug!),
    enabled: !!slug,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const channel = channelQuery.data ?? null;

  const isOwner = user && channel && channel.owner_id === user.id;

  const canPublishQuery = useQuery({
    queryKey: ['channel-can-publish', channel?.id],
    queryFn: () => (channel ? isChannelOwnerOrEditor(channel.id) : Promise.resolve(false)),
    enabled: !!channel?.id && !!user,
    staleTime: 60 * 1000,
  });
  const canPublish = canPublishQuery.data ?? false;

  const subscribedQuery = useQuery({
    queryKey: ['channel-subscribed', channel?.id],
    queryFn: () => (channel ? isSubscribedToChannel(channel.id) : Promise.resolve(false)),
    enabled: !!channel && !!user,
    staleTime: 60 * 1000,
  });

  const isSubscribed = subscribedQuery.data ?? false;

  const postsQuery = useQuery({
    queryKey: [...queryKeys.postsChannel(channel?.id ?? ''), page],
    queryFn: () =>
      getPosts({
        channelId: channel!.id,
        page,
        limit: PAGE_SIZE,
      }),
    enabled: !!channel?.id,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
  });

  const posts = postsQuery.data?.posts ?? [];
  const total = postsQuery.data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  useDocumentTitle(channel ? channel.name : t('appShell.title.channel'));

  const handleSubscribe = useCallback(async () => {
    if (!channel || !user) return;
    try {
      await subscribeToChannel(channel.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedChannels() });
      queryClient.invalidateQueries({ queryKey: ['channel-subscribed', channel.id] });
      toast.success(t('channel.subscribe'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to subscribe');
    }
  }, [channel, user, queryClient, t]);

  const handleUnsubscribe = useCallback(async () => {
    if (!channel || !user) return;
    try {
      await unsubscribeFromChannel(channel.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedChannels() });
      queryClient.invalidateQueries({ queryKey: ['channel-subscribed', channel.id] });
      toast.success(t('channel.unsubscribe'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to unsubscribe');
    }
  }, [channel, user, queryClient, t]);

  // TopBar: channel name + subscribers; right actions: search, (panel toggle in TopBar when rightPanelContent set), menu. Right panel content: channel info.
  useEffect(() => {
    if (!channel) {
      setCustomTitle(null);
      setRightActions(null);
      setRightPanelContent(null);
      setRightPanelOpen(false);
      return;
    }
    const subs = channel.subscribers_count ?? 0;
    setCustomTitle(
      <div className="flex flex-col justify-center gap-0.5 min-w-0 py-0.5">
        <span className="truncate text-sm font-medium text-foreground">
          {channel.name}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {subs.toLocaleString()} {t('channel.subscribers')}
        </span>
      </div>
    );
    setRightPanelContent(
      <div className="space-y-3 p-3 pt-4">
        <ChannelInfoContent
          channel={channel}
          isOwner={!!isOwner}
          isSubscribed={isSubscribed}
          onSubscribe={handleSubscribe}
          onUnsubscribe={handleUnsubscribe}
          onReport={() => setShowReportDialog(true)}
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
                {t('channel.manage')}
              </DropdownMenuItem>
            )}
            {canPublish && (
              <DropdownMenuItem onClick={() => setShowPostEditor(true)}>
                {t('channel.publish')}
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
  }, [channel, t, setCustomTitle, setRightActions, setRightPanelContent, setRightPanelOpen, setCommandPaletteOpen, isOwner, canPublish, isSubscribed, handleSubscribe, handleUnsubscribe]);

  const handlePostCreated = () => {
    setShowPostEditor(false);
    queryClient.invalidateQueries({ queryKey: queryKeys.postsChannel(channel?.id ?? '') });
  };

  if (channelQuery.isLoading || (slug && !channel && !channelQuery.isError)) {
    return (
      <main id="main" className="container py-6 px-4 sm:px-6">
        <Card className="border-border/60 rounded-[var(--radius-md)]">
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

  if (channelQuery.isError || !channel) {
    return (
      <main id="main" className="container py-6 px-4 sm:px-6">
        <Card className="border-destructive/50">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
            <p className="text-lg font-medium">{t('common.error')}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t('channel.notFound')}</p>
            <Button variant="outline" onClick={() => navigate(`${communityBase}/posts`)} className="mt-4 min-w-[44px]">
              {t('common.back')}
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main id="main" className={insideAppShell ? 'container py-6 px-4 sm:px-6 pb-24' : 'container py-8 px-4 sm:px-6 pb-24'}>
      <div className="space-y-6">
        {/* Manage channel (owner only); Publish via TopBar menu */}
        {isOwner && channel && (
          <ChannelManageSheet
            channelId={channel.id}
            open={showManageSheet}
            onOpenChange={setShowManageSheet}
          />
        )}

        <ReportDialog
          open={showReportDialog}
          onOpenChange={setShowReportDialog}
          targetType="channel"
          targetId={channel.id}
          targetLabel={channel.name}
        />

        {/* Post editor (owner or editor) */}
        {canPublish && showPostEditor && (
          <ChannelPostEditor
            channelId={channel.id}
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
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('channel.noPosts')}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t('channel.noPostsDescription')}</p>
              {canPublish && (
                <Button className="mt-4 min-w-[44px]" onClick={() => setShowPostEditor(true)}>
                  {t('channel.publish')}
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
                isFromSubscribedChannel={isSubscribed}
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

      {/* Fixed bottom bar: Subscribe / Unsubscribe (like Telegram "DISCUSS") */}
      {user && (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-end gap-2 border-t border-border/50 bg-background/95 backdrop-blur px-4 py-3 safe-area-pb"
          style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))', paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          {!isOwner && (
            <Button
              variant={isSubscribed ? 'outline' : 'default'}
              size="sm"
              className="min-h-[44px] min-w-[44px] uppercase tracking-wide font-medium"
              onClick={isSubscribed ? handleUnsubscribe : handleSubscribe}
              disabled={subscribedQuery.isFetching}
            >
              {isSubscribed ? t('channel.unsubscribe') : t('channel.subscribe')}
            </Button>
          )}
        </div>
      )}

    </main>
  );
}
