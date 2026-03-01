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
  getDiscussionPoll,
  incrementDiscussionViews,
  reactToDiscussion,
} from '@/api/discussions';
import { ArticleComments } from '@/components/article-page';
import { PollWidget } from '@/components/community/PollWidget';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Discussion, DiscussionsResponse } from '@/types/discussion';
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

  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);
  /** Bump to force useMemo to re-read list cache after we update reaction (cache update doesn't change queryClient ref) */
  const [reactionUpdateVersion, setReactionUpdateVersion] = useState(0);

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

  const discussion = cachedDiscussion ?? discussionQuery.data;
  const effectivePoll = discussion?.type === 'poll' ? (pollQuery.data ?? discussion.poll) : discussion?.poll;

  const viewedFromCacheRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!id || !cachedDiscussion) return;
    if (viewedFromCacheRef.current.has(id)) return;
    viewedFromCacheRef.current.add(id);
    incrementDiscussionViews(id);
  }, [id, cachedDiscussion?.id]);

  useDocumentTitle(discussion?.title || t('community.discussion'));

  // Right panel: author card, stats, report (same pattern as BlogPage / ProfilePage)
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

  const handleReactToDiscussion = async (code: string) => {
    if (!user || !id) return;
    try {
      const result = await reactToDiscussion(id, code);
      const updated = {
        ...discussion!,
        likes_count: result.likes_count,
        dislikes_count: result.dislikes_count,
        reaction_counts: result.reaction_counts,
        user_reaction: result.user_reaction ?? null,
      };
      queryClient.setQueryData(['discussion', id, realmId ?? ''], updated);
      // When discussion was opened from list, it comes from list cache — update every list that contains this discussion so UI reflects the reaction
      queryClient.setQueriesData<{ discussions: typeof discussion[]; total: number }>(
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
    } catch {
      // silently fail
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

  const status = statusConfig[discussion.status] || statusConfig.open;
  const TypeIcon =
    discussion.type === 'question'
      ? HelpCircle
      : discussion.type === 'poll'
        ? BarChart3
        : MessageSquare;
  const authorInitial = (discussion.author.nickname || '?')[0]?.toUpperCase();
  const isAuthor =
    user && discussion && String((user as unknown as Record<string, unknown>).id) === discussion.author_id;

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
