import { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useScrollToComment } from '@/hooks/useScrollToComment';
import { useCommunityBasePath, useRealmId, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { useAdminRole } from '@/hooks/useAdminRole';
import { getProfilePath } from '@/lib/realms';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import {
  ChatCircle,
  Share,
  Eye,
  Flag,
  DotsThree,
} from '@phosphor-icons/react';
import { ReactionBar } from '@/components/ReactionBar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { logger } from '@/lib/logger';
import { toast } from 'sonner';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import { getDiscussion, getDiscussionPoll, incrementDiscussionViews } from '@/api/discussions';
import { useDiscussionReactionMutation } from '@/hooks/useDiscussionReactionMutation';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
  // Do not show right panel (author card) on discussion page — clear on enter, cleanup on leave
  useEffect(() => {
    setRightPanelContent(null);
    setRightPanelOpen(false);
    return () => {
      setRightPanelContent(null);
      setRightPanelOpen(false);
    };
  }, [setRightPanelContent, setRightPanelOpen]);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const cachedDiscussion = useMemo(
    () => (id ? getDiscussionFromListCache(queryClient, id) : null),
    [queryClient, id]
  );

  const discussionQuery = useQuery({
    queryKey: ['discussion', id, realmId ?? ''],
    queryFn: () => getDiscussion(id!, { realmId: realmId ?? undefined }),
    enabled: !!id,
    placeholderData: cachedDiscussion ?? undefined,
  });

  const pollQuery = useQuery({
    queryKey: ['discussion-poll', id],
    queryFn: () => getDiscussionPoll(id!, user?.id?.toString()),
    enabled: !!id && discussionQuery.data?.type === 'poll',
  });

  const discussion = discussionQuery.data;
  const effectivePoll = discussion?.type === 'poll' ? (pollQuery.data ?? discussion.poll) : discussion?.poll;

  const reactMutation = useDiscussionReactionMutation(id!, {
    currentDiscussion: discussion ?? undefined,
    realmId,
  });

  const handleReactToDiscussion = (code: string) => {
    if (!user || !id) return;
    reactMutation.mutate(
      { reaction: code },
      {
        onError: (err) => {
          logger.error('[DiscussionDetailPage] react failed', err);
          toast.error(t('article.reactionError'));
        },
      }
    );
  };

  const viewedFromCacheRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!id || !cachedDiscussion) return;
    if (viewedFromCacheRef.current.has(id)) return;
    viewedFromCacheRef.current.add(id);
    incrementDiscussionViews(id);
  }, [id, cachedDiscussion?.id]);

  useScrollToComment();

  useDocumentTitle(discussion?.title || t('community.discussion'));

  if (discussionQuery.isLoading && !cachedDiscussion) {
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

  const authorInitial = (discussion.author.username || '?')[0]?.toUpperCase();
  const { isAdmin = false, isModerator = false } = useAdminRole() || {};
  const isAuthor =
    user && discussion && String((user as unknown as Record<string, unknown>).id) === discussion.author_id;
  const canManageDiscussion = isAuthor || isAdmin || isModerator;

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
    if (!id || !canManageDiscussion) return;
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!id || !canManageDiscussion) return;
    setIsDeleting(true);
    try {
      await deleteDiscussion(id);
      toast.success(t('community.discussionDeleted') ?? 'Обсуждение удалено');
      setDeleteConfirmOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['discussions'] });
      navigate(`${communityBase}/discussions`);
    } catch (err) {
      logger.error('[DiscussionDetailPage] deleteDiscussion failed', err);
      toast.error(t('community.deleteDiscussionError') ?? 'Не удалось удалить обсуждение');
    } finally {
      setIsDeleting(false);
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
            <div className="flex flex-col gap-3 sm:gap-4">
              {/* Author row: avatar + name + time, menu on the right */}
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  className="h-9 w-9 shrink-0 cursor-pointer rounded-[var(--radius-md)]"
                  onClick={() => navigate(getProfilePath(realmSlug, String(discussion.author.id)))}
                >
                  <AvatarImage
                    src={normalizeR2Url(discussion.author.avatar_url || '') ?? undefined}
                    alt={discussion.author.username}
                  />
                  <AvatarFallback className="text-xs rounded-[var(--radius-md)]">
                    {authorInitial}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-foreground truncate leading-tight">
                    {discussion.author.username || discussion.author.tag || 'User'}
                  </span>
                  <span className="text-xs text-muted-foreground leading-tight">
                    {timeAgo(discussion.published_at, t)}
                    {discussion.author.tag && (
                      <> · @{discussion.author.tag}</>
                    )}
                  </span>
                </div>
                <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-[var(--radius-md)] text-muted-foreground/60 hover:text-foreground hover:bg-muted/60"
                          aria-label={t('common.moreOptions') || 'More options'}
                        >
                          <DotsThree size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={handleShareDiscussion}>
                          <Share size={16} className="mr-2" />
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
                        {canManageDiscussion && (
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
                      className="cursor-pointer rounded-[var(--radius-xs)] text-[11px] sm:text-xs px-2 py-0.5 font-semibold bg-primary/5 text-primary hover:bg-primary/10 transition-colors"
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
                    disabled={!user || reactMutation.isPending}
                  />
                </div>
                <div className="flex items-center gap-3 text-[11px] sm:text-xs text-muted-foreground/90 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <ChatCircle size={16} className="shrink-0" />
                    <span>{discussion.replies_count}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye className="h-4 w-4 shrink-0" />
                    <span className="font-medium">{discussion.views}</span>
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
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('community.deleteDiscussion') ?? 'Удалить обсуждение'}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('community.deleteDiscussionConfirm') ?? 'Удалить обсуждение?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {t('common.cancel') ?? 'Отмена'}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteConfirm();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (t('common.deleting') ?? 'Удаление...') : (t('community.deleteDiscussion') ?? 'Удалить обсуждение')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
