import { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import {
  MessageSquare,
  HelpCircle,
  BarChart3,
  Share2,
  CheckCircle2,
  Send,
  Loader2,
  Trash2,
  Eye,
  Flag,
} from 'lucide-react';
import { ReactionBar } from '@/components/ReactionBar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import {
  getDiscussion,
  getDiscussionReplies,
  getDiscussionPoll,
  incrementDiscussionViews,
  createReply,
  deleteReply,
  reactToReply,
  reactToDiscussion,
  acceptReply,
} from '@/api/discussions';
import { PollWidget } from '@/components/community/PollWidget';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Discussion, DiscussionReply, DiscussionsResponse } from '@/types/discussion';
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog';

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

const statusConfig = {
  open: { color: 'bg-primary/10 text-primary', label: 'discussion.statusOpen' },
  resolved: { color: 'bg-primary/15 text-primary', label: 'discussion.statusResolved' },
  closed: { color: 'bg-muted text-muted-foreground', label: 'discussion.statusClosed' },
} as const;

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

  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);

  const cachedDiscussion = useMemo(
    () => (id ? getDiscussionFromListCache(queryClient, id) : null),
    [queryClient, id]
  );

  const discussionQuery = useQuery({
    queryKey: ['discussion', id, realmId ?? ''],
    queryFn: () => getDiscussion(id!, { realmId: realmId ?? undefined }),
    enabled: !!id && !cachedDiscussion,
  });

  const repliesQuery = useQuery({
    queryKey: ['discussion-replies', id],
    queryFn: () => getDiscussionReplies(id!),
    enabled: !!id,
  });

  const pollQuery = useQuery({
    queryKey: ['discussion-poll', id],
    queryFn: () => getDiscussionPoll(id!, user?.id),
    enabled: !!id && !!cachedDiscussion && (cachedDiscussion?.type === 'poll'),
  });

  const discussion = cachedDiscussion ?? discussionQuery.data;
  const replies = repliesQuery.data || [];
  const effectivePoll = discussion?.type === 'poll' ? (pollQuery.data ?? discussion.poll) : discussion?.poll;

  const viewedFromCacheRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!id || !cachedDiscussion) return;
    if (viewedFromCacheRef.current.has(id)) return;
    viewedFromCacheRef.current.add(id);
    incrementDiscussionViews(id);
  }, [id, cachedDiscussion?.id]);

  useDocumentTitle(discussion?.title || t('community.discussion'));

  // Right panel: author card, stats, report (same pattern as ChannelPage / ProfilePage)
  useEffect(() => {
    if (!discussion) {
      setRightPanelContent(null);
      setRightPanelOpen(false);
      return;
    }
    const authorInitial = (discussion.author.nickname || '?')[0]?.toUpperCase();
    const panel = (
      <div className="space-y-3 p-3 pt-4">
        <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden p-4">
          <div className="flex flex-col items-center text-center">
            <Avatar
              className="h-16 w-16 cursor-pointer rounded-[var(--radius-md)] border-2 border-background shrink-0"
              onClick={() => navigate(getProfilePath(realmSlug, String(discussion.author.id)))}
            >
              <AvatarImage
                src={normalizeR2Url(discussion.author.avatar_url || '') ?? undefined}
                alt={discussion.author.nickname}
              />
              <AvatarFallback className="rounded-[var(--radius-md)] text-lg">{authorInitial}</AvatarFallback>
            </Avatar>
            <button
              type="button"
              className="mt-2 text-sm font-medium hover:underline text-foreground"
              onClick={() => navigate(getProfilePath(realmSlug, String(discussion.author.id)))}
            >
              {discussion.author.nickname || discussion.author.tag || 'User'}
            </button>
            <p className="text-xs text-muted-foreground mt-0.5">{timeAgo(discussion.published_at, t)}</p>
          </div>
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground border-t border-border/50 pt-3">
            <span className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {discussion.views}
            </span>
            <span className="flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              {discussion.replies_count} {t('community.replies')}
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
              {t('report.title')}
            </Button>
          )}
        </div>
      </div>
    );
    setRightPanelContent(panel);
    return () => {
      setRightPanelContent(null);
      setRightPanelOpen(false);
    };
  }, [
    discussion,
    realmSlug,
    navigate,
    t,
    user,
    setRightPanelContent,
    setRightPanelOpen,
    setReportTarget,
    setReportOpen,
  ]);

  const handleReply = async () => {
    if (!replyText.trim() || !user || !id || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await createReply(id, { content: replyText.trim() });
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['discussion-replies', id] });
      queryClient.invalidateQueries({ queryKey: ['discussion', id] });
    } catch {
      // silently fail
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAcceptReply = async (replyId: string) => {
    if (!user || !id) return;
    try {
      await acceptReply(id, replyId);
      queryClient.invalidateQueries({ queryKey: ['discussion', id] });
      queryClient.invalidateQueries({ queryKey: ['discussion-replies', id] });
    } catch {
      // silently fail
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    try {
      await deleteReply(replyId);
      queryClient.invalidateQueries({ queryKey: ['discussion-replies', id] });
      queryClient.invalidateQueries({ queryKey: ['discussion', id] });
    } catch {
      // silently fail
    }
  };

  const handleReactToReply = async (replyId: string, code: string) => {
    if (!user) return;
    try {
      const result = await reactToReply(replyId, code);
      queryClient.setQueryData(
        ['discussion-replies', id],
        (old: DiscussionReply[] | undefined) => {
          if (!old) return old;
          return old.map((r) =>
            r.id === replyId
              ? {
                  ...r,
                  likes_count: result.likes_count,
                  dislikes_count: result.dislikes_count,
                  reaction_counts: result.reaction_counts,
                  user_reaction: result.user_reaction ?? null,
                }
              : r
          );
        }
      );
    } catch {
      // silently fail
    }
  };

  const handleReactToDiscussion = async (code: string) => {
    if (!user || !id) return;
    try {
      const result = await reactToDiscussion(id, code);
      queryClient.setQueryData(['discussion', id], (old: typeof discussion | undefined) => {
        if (!old) return old;
        return {
          ...old,
          likes_count: result.likes_count,
          dislikes_count: result.dislikes_count,
          reaction_counts: result.reaction_counts,
          user_reaction: result.user_reaction ?? null,
        };
      });
    } catch {
      // silently fail
    }
  };

  const isAuthor =
    user && discussion && String((user as unknown as Record<string, unknown>).id) === discussion.author_id;

  // Sort: accepted first, then by likes
  const sortedReplies = [...replies].sort((a, b) => {
    if (a.is_accepted && !b.is_accepted) return -1;
    if (!a.is_accepted && b.is_accepted) return 1;
    return (b.likes_count - b.dislikes_count) - (a.likes_count - a.dislikes_count);
  });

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

  const status = statusConfig[discussion.status] || statusConfig.open;
  const TypeIcon =
    discussion.type === 'question'
      ? HelpCircle
      : discussion.type === 'poll'
        ? BarChart3
        : MessageSquare;
  const authorInitial = (discussion.author.nickname || '?')[0]?.toUpperCase();

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        {/* Discussion header */}
        <Card>
          <CardContent className="p-6">
            {/* Type + status */}
            <div className="mb-3 flex items-center gap-2">
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-md',
                  discussion.type === 'question' && 'bg-primary/10 text-primary',
                  discussion.type === 'poll' && 'bg-primary/5 text-primary/80',
                  discussion.type === 'discussion' && 'bg-primary/10 text-primary'
                )}
              >
                <TypeIcon className="h-4 w-4" />
              </div>
              <Badge variant="secondary" className={cn('text-xs', status.color)}>
                {t(status.label)}
              </Badge>
              <div className="flex-1" />
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Eye className="h-3 w-3" />
                {discussion.views}
              </span>
            </div>

            {/* Title */}
            <h1 className="mb-3 text-xl font-bold leading-tight">{discussion.title}</h1>

            {/* Author + time */}
            <div className="mb-4 flex items-center gap-3">
              <Avatar
                className="h-8 w-8 cursor-pointer"
                onClick={() => navigate(getProfilePath(realmSlug, String(discussion.author.id)))}
              >
                <AvatarImage
                  src={normalizeR2Url(discussion.author.avatar_url || '') ?? undefined}
                  alt={discussion.author.nickname}
                />
                <AvatarFallback className="text-xs">{authorInitial}</AvatarFallback>
              </Avatar>
              <div>
                <button
                  className="text-sm font-medium hover:underline"
                  onClick={() => navigate(getProfilePath(realmSlug, String(discussion.author.id)))}
                >
                  {discussion.author.nickname || discussion.author.tag || 'User'}
                </button>
                <p className="text-xs text-muted-foreground">
                  {timeAgo(discussion.published_at, t)}
                </p>
              </div>
            </div>

            {/* Content */}
            <div className="mb-4 whitespace-pre-wrap text-sm leading-relaxed">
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
              <div className="mb-4 flex flex-wrap gap-1.5">
                {discussion.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="cursor-pointer text-xs"
                    onClick={() => navigate(`${communityBase}/discussions?tag=${tag}`)}
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* Reactions on topic */}
            <div className="mb-4">
              <ReactionBar
                userReaction={discussion.user_reaction ?? null}
                reactionCounts={discussion.reaction_counts}
                onReact={handleReactToDiscussion}
                disabled={!user}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 border-t pt-3">
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <MessageSquare className="h-4 w-4" />
                {discussion.replies_count} {t('community.replies')}
              </span>
              <div className="flex-1" />
              {user && !isAuthor && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-destructive"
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
                </Button>
              )}
              <Button variant="ghost" size="sm" className="gap-1.5">
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Replies */}
        <div className="mt-6">
          <h2 className="mb-4 text-lg font-semibold">
            {t('community.replies')} ({sortedReplies.length})
          </h2>

          {/* Reply form */}
          {user ? (
            <Card className="mb-4">
              <CardContent className="p-4">
                <textarea
                  className="w-full resize-none border-0 bg-transparent text-sm placeholder:text-muted-foreground/60 focus:outline-none"
                  placeholder={
                    discussion.type === 'question'
                      ? t('community.writeAnswer')
                      : t('community.writeReply')
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={3}
                />
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    className="gap-1.5"
                    disabled={!replyText.trim() || isSubmitting}
                    onClick={handleReply}
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {t('common.send')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="mb-4 border-dashed">
              <CardContent className="flex items-center justify-center py-6">
                <Button variant="outline" size="sm" onClick={() => navigate('/auth')}>
                  {t('community.loginToReply')}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Replies list */}
          <div className="space-y-3">
            {sortedReplies.map((reply) => {
              const rAuthorInitial = (reply.author.nickname || '?')[0]?.toUpperCase();
              const isOwnReply =
                user && String((user as unknown as Record<string, unknown>).id) === reply.author_id;

              return (
                <Card
                  key={reply.id}
                  className={cn(reply.is_accepted && 'border-primary/50 bg-primary/5')}
                >
                  <CardContent className="p-4">
                    {reply.is_accepted && (
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-primary">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('discussion.acceptedAnswer')}
                      </div>
                    )}
                    <div className="flex gap-3">
                      <Avatar
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => navigate(getProfilePath(realmSlug, String(reply.author.id)))}
                      >
                        <AvatarImage
                          src={normalizeR2Url(reply.author.avatar_url || '') ?? undefined}
                          alt={reply.author.nickname}
                        />
                        <AvatarFallback className="text-[10px]">{rAuthorInitial}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center gap-2">
                          <button
                            className="text-xs font-medium hover:underline"
                            onClick={() => navigate(getProfilePath(realmSlug, String(reply.author.id)))}
                          >
                            {reply.author.nickname || 'User'}
                          </button>
                          <span className="text-xs text-muted-foreground">
                            {timeAgo(reply.created_at, t)}
                          </span>
                        </div>
                        <div className="mb-2 whitespace-pre-wrap text-sm">{reply.content}</div>
                        <div className="flex items-center gap-1 flex-wrap">
                          <ReactionBar
                            userReaction={reply.user_reaction ?? null}
                            reactionCounts={reply.reaction_counts}
                            onReact={(code) => handleReactToReply(reply.id, code)}
                            disabled={!user}
                            primaryReactionCode="heart"
                          />
                          {/* Accept button (only for Q&A, only for author) */}
                          {isAuthor &&
                            discussion.type === 'question' &&
                            !reply.is_accepted && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 gap-1 px-1.5 text-xs text-primary hover:text-primary/80"
                                onClick={() => handleAcceptReply(reply.id)}
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                {t('discussion.acceptAnswer')}
                              </Button>
                            )}
                          <div className="flex-1" />
                          {isOwnReply && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleDeleteReply(reply.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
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
