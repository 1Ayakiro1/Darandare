import { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmId, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import {
  MessageSquare,
  HelpCircle,
  BarChart3,
  Share2,
  Eye,
  Flag,
  MoreHorizontal,
} from 'lucide-react';
import { ReactionBar } from '@/components/ReactionBar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { logger } from '@/lib/logger';
import { toast } from 'sonner';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import {
  getDiscussion,
  getDiscussionPoll,
  incrementDiscussionViews,
  reactToDiscussion,
} from '@/api/discussions';
import { ArticleComments } from '@/components/article-page';
import { PollWidget } from '@/components/community/PollWidget';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Discussion, DiscussionsResponse } from '@/types/discussion';
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { deleteDiscussion } from '@/api/discussions';

/** Get discussion from list cache when navigating from /discussions so we don't refetch the topic */
function getDiscussionFromListCache(
  queryClient: QueryClient,
  discussionId: string
): Discussion | null {
  if (!discussionId) return null;
  const queries = queryClient.getQueriesData<DiscussionsResponse>({
    queryKey: ['discussions'],
    exact: false,
  });
  for (const [, data] of queries) {
    const d = data?.discussions?.find((x) => x.id === discussionId);
    if (d) return d;
  }
  return null;
}

function timeAgo(dateStr: string, t: (key: string) => string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return t('common.justNow');
  if (diff < 3600) return `${Math.floor(diff / 60)}${t('common.minuteShort')}`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}${t('common.hourShort')}`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}${t('common.dayShort')}`;
  return new Date(dateStr).toLocaleDateString();
}

export default function DiscussionDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { setRightPanelContent, setRightPanelOpen } = useAppShell();

  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);
  /** Bump to force useMemo to re-read list cache after we update reaction (cache update doesn't change queryClient ref) */
  const [reactionUpdateVersion, setReactionUpdateVersion] = useState(0);
  /** Local overlay for reaction data — ensures immediate UI update when API succeeds (cache update may not trigger re-render in some navigation paths) */
  const [reactionOverlay, setReactionOverlay] = useState<{
    likes_count: number;
    dislikes_count: number;
    reaction_counts: Record<string, number>;
    user_reaction: string | null;
  } | null>(null);

  const cachedDiscussion = useMemo(
    () => (id ? getDiscussionFromListCache(queryClient, id) : null),
    [queryClient, id, reactionUpdateVersion]
  );

  const discussionQuery = useQuery({
    queryKey: ['discussion', id, realmId ?? ''],
    queryFn: () => getDiscussion(id!, { realmId: realmId ?? undefined }),
    enabled: !!id && !cachedDiscussion,
  });

  const pollQuery = useQuery({
    queryKey: ['discussion-poll', id],
    queryFn: () => getDiscussionPoll(id!, user?.id),
    enabled: !!id && !!cachedDiscussion && (cachedDiscussion?.type === 'poll'),
  });

  const baseDiscussion = cachedDiscussion ?? discussionQuery.data;
  const discussion =
    baseDiscussion && reactionOverlay
      ? { ...baseDiscussion, ...reactionOverlay }
      : baseDiscussion;
  const effectivePoll = discussion?.type === 'poll' ? (pollQuery.data ?? discussion.poll) : discussion?.poll;

  useEffect(() => {
    setReactionOverlay(null);
  }, [id]);

  const viewedFromCacheRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!id || !cachedDiscussion) return;
    if (viewedFromCacheRef.current.has(id)) return;
    viewedFromCacheRef.current.add(id);
    incrementDiscussionViews(id);
  }, [id, cachedDiscussion?.id]);

  useDocumentTitle(discussion?.title || t('community.discussion'));

  // Refs to avoid rightPanelNode changing every render (navigate/t are new refs each render)
  const navigateRef = useRef(navigate);
  const tRef = useRef(t);
  navigateRef.current = navigate;
  tRef.current = t;

  // Right panel: author card, stats, report. Depend only on primitives so the node reference
  // is stable and we don't trigger setRightPanelContent every render (avoids Maximum update depth in Sheet).
  const rightPanelNode = useMemo(() => {
    if (!discussion) return null;
    const authorInitial = (discussion.author.nickname || '?')[0]?.toUpperCase();
    const nav = () => navigateRef.current(getProfilePath(realmSlug, String(discussion.author.id)));
    const tr = (key: string) => tRef.current(key);
    return (
      <div className="space-y-3 p-3 pt-4">
        <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden p-4">
          <div className="flex flex-col items-center text-center">
            <Avatar
              className="h-16 w-16 cursor-pointer rounded-[var(--radius-md)] border-2 border-background shrink-0"
              onClick={nav}
            >
              <AvatarImage
                src={normalizeR2Url(discussion.author.avatar_url || '') ?? undefined}
                alt={discussion.author.nickname}
              />
              <AvatarFallback className="rounded-[var(--radius-md)] text-lg">{authorInitial}</AvatarFallback>
            </Avatar>
            <button type="button" className="mt-2 text-sm font-medium hover:underline text-foreground" onClick={nav}>
              {discussion.author.nickname || discussion.author.tag || 'User'}
            </button>
            <p className="text-xs text-muted-foreground mt-0.5">{timeAgo(discussion.published_at, tr)}</p>
          </div>
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground border-t border-border/50 pt-3">
            <span className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {discussion.views}
            </span>
            <span className="flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              {discussion.replies_count} {tr('community.replies')}
            </span>
          </div>
          {user && String((user as unknown as Record<string, unknown>).id) !== discussion.author_id && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full gap-1.5 text-destructive hover:text-destructive"
              onClick={() => {
                setReportTarget({
                  type: 'discussion',
                  id: discussion.id,
                  label: discussion.title,
                });
                setReportOpen(true);
              }}
            >
              <Flag className="h-4 w-4" />
              {tr('report.title')}
            </Button>
          )}
        </div>
      </div>
    );
  }, [
    discussion?.id,
    discussion?.views,
    discussion?.replies_count,
    discussion?.published_at,
    discussion?.author?.id,
    discussion?.author?.nickname,
    discussion?.author?.avatar_url,
    discussion?.author_id,
    discussion?.title,
    realmSlug,
    user?.id,
  ]);

  useEffect(() => {
    if (!rightPanelNode) {
      setRightPanelContent(null);
      setRightPanelOpen(false);
      return;
    }
    setRightPanelContent(rightPanelNode);
    setRightPanelOpen(true);
    return () => {
      setRightPanelContent(null);
      setRightPanelOpen(false);
    };
  }, [rightPanelNode, setRightPanelContent, setRightPanelOpen]);

  const handleReactToDiscussion = async (code: string) => {
    if (!user || !id) return;
    try {
      const result = await reactToDiscussion(id, code);
      const overlay = {
        likes_count: result.likes_count,
        dislikes_count: result.dislikes_count,
        reaction_counts: result.reaction_counts,
        user_reaction: result.user_reaction ?? null,
      };
      setReactionOverlay(overlay);
      const updated = {
        ...baseDiscussion!,
        ...overlay,
      };
      queryClient.setQueryData(['discussion', id, realmId ?? ''], updated);
      queryClient.setQueriesData<{ discussions: Discussion[]; total: number }>(
        { queryKey: ['discussions'], exact: false },
        (old) => {
          if (!old?.discussions?.some((d) => d.id === id)) return old;
          return {
            ...old,
            discussions: old.discussions.map((d) => (d.id === id ? updated : d)),
          };
        }
      );
      setReactionUpdateVersion((v) => v + 1);
    } catch (err) {
      logger.error('[DiscussionDetailPage] reactToDiscussion failed', err);
      toast.error(t('article.reactionError'));
    }
  };

  if (discussionQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
          <Skeleton className="mb-4 h-8 w-48" />
          <Card>
            <CardContent className="space-y-4 p-6">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        </div>
    );
  }

  if (!discussion) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <p className="text-center text-muted-foreground">{t('common.notFound')}</p>
      </div>
    );
  }

  const TypeIcon = discussion.type === 'poll' ? BarChart3 : MessageSquare;
  const authorInitial = (discussion.author.nickname || '?')[0]?.toUpperCase();
  const isAuthor =
    user && discussion && String((user as unknown as Record<string, unknown>).id) === discussion.author_id;

  const handleShareDiscussion = async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${communityBase}/discussions/${discussion.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: discussion.title, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        toast.success(t('article.copied'), {
          description: t('article.shareLink'),
        });
      }
    } catch {
      // ignore AbortError etc.
    }
  };

  const handleDeleteDiscussion = async () => {
    if (!id || !isAuthor) return;
    const confirmed = window.confirm(t('community.deleteDiscussionConfirm') ?? 'Удалить обсуждение?');
    if (!confirmed) return;
    try {
      await deleteDiscussion(id);
      toast.success(t('community.discussionDeleted') ?? 'Обсуждение удалено');
      await queryClient.invalidateQueries({ queryKey: ['discussions'] });
      navigate(`${communityBase}/discussions`);
    } catch (err) {
      logger.error('[DiscussionDetailPage] deleteDiscussion failed', err);
      toast.error(t('community.deleteDiscussionError') ?? 'Не удалось удалить обсуждение');
    }
  };

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        {/* Discussion header — layout and style aligned with DiscussionCard/ArticleCard */}
        <Card
          className="rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none"
          style={{ borderRadius: 'var(--radius-md)' }}
        >
          <CardContent className="p-4 sm:p-5">
            <div className="flex gap-3 sm:gap-4">
              {/* Avatar */}
              <div className="flex flex-col items-center shrink-0 pt-0.5">
                <Avatar
                  className="h-9 w-9 cursor-pointer rounded-[var(--radius-md)]"
                  onClick={() => navigate(getProfilePath(realmSlug, String(discussion.author.id)))}
                >
                  <AvatarImage
                    src={normalizeR2Url(discussion.author.avatar_url || '') ?? undefined}
                    alt={discussion.author.nickname}
                  />
                  <AvatarFallback className="text-xs rounded-[var(--radius-md)]">
                    {authorInitial}
                  </AvatarFallback>
                </Avatar>
              </div>

              {/* Main content */}
              <div className="min-w-0 flex-1 space-y-2 sm:space-y-2.5">
                {/* Top row: author, time, status, menu */}
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-foreground truncate leading-tight">
                        {discussion.author.nickname || discussion.author.tag || 'User'}
                      </span>
                      <span className="text-xs text-muted-foreground leading-tight">
                        {timeAgo(discussion.published_at, t)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-[var(--radius-md)] text-muted-foreground/60 hover:text-foreground hover:bg-muted/60"
                          aria-label={t('common.moreOptions') || 'More options'}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={handleShareDiscussion}>
                          <Share2 className="mr-2 h-4 w-4" />
                          {t('article.actions.share')}
                        </DropdownMenuItem>
                        {user && !isAuthor && (
                          <DropdownMenuItem
                            onSelect={() => {
                              setReportTarget({
                                type: 'discussion',
                                id: discussion.id,
                                label: discussion.title,
                              });
                              setReportOpen(true);
                            }}
                          >
                            <Flag className="mr-2 h-4 w-4" />
                            {t('report.title')}
                          </DropdownMenuItem>
                        )}
                        {isAuthor && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={handleDeleteDiscussion}
                              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            >
                              {t('community.deleteDiscussion') ?? 'Удалить обсуждение'}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Title */}
                <h1 className="text-lg sm:text-xl font-semibold leading-snug break-words">
                  {discussion.title}
                </h1>

                {/* Content */}
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                  {discussion.content}
                </div>

            {/* Poll */}
            {effectivePoll && (
              <div className="mb-4">
                <PollWidget poll={effectivePoll} />
              </div>
            )}

            {/* Tags */}
            {discussion.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {discussion.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="cursor-pointer rounded-[var(--radius-xs)] text-[11px] sm:text-xs px-2 py-0.5 font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                    onClick={() =>
                      navigate(`${communityBase}/discussions?tag=${encodeURIComponent(tag)}`)
                    }
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

                {/* Reactions + meta row, aligned with list cards */}
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-0.5">
                  <div className="min-w-0 flex-1">
                    <ReactionBar
                      userReaction={discussion.user_reaction ?? null}
                      reactionCounts={discussion.reaction_counts}
                      onReact={handleReactToDiscussion}
                      disabled={!user}
                    />
                  </div>
                  <div className="flex items-center gap-3 text-[11px] sm:text-xs text-muted-foreground/90 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4 shrink-0" />
                      <span>{discussion.replies_count}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Eye className="h-4 w-4 shrink-0" />
                      <span className="font-medium">{discussion.views}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Replies — same module as articles */}
        <div className="mt-6">
          <ArticleComments
            entityType="discussion"
            entityId={id!}
            onAuthRequired={() => navigate('/auth')}
            onCommentsChange={() => {
              queryClient.invalidateQueries({ queryKey: ['discussion-replies', id] })
              queryClient.invalidateQueries({ queryKey: ['discussion', id] })
            }}
          />
        </div>
      </div>
      {reportTarget && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={(open) => {
            setReportOpen(open);
            if (!open) {
              setReportTarget(null);
            }
          }}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetLabel={reportTarget.label}
        />
      )}
    </>
  );
}
