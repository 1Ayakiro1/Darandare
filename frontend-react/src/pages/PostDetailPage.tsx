import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MessageCircle,
  Share2,
  Trash2,
  Send,
  Loader2,
  Flag,
} from 'lucide-react';
import { ReactionBar } from '@/components/ReactionBar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import { getPost, reactToPost, getPostComments, createPostComment, deletePostComment } from '@/api/posts';
import { queryKeys } from '@/lib/queryConstants';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Post } from '@/types/post';
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog';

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

export default function PostDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { setRightPanelContent, setRightPanelOpen } = useAppShell();

  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReacting, setIsReacting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);

  const postQuery = useQuery({
    queryKey: ['post', id, realmId ?? ''],
    queryFn: () => getPost(id!, { realmId: realmId ?? undefined }),
    enabled: !!id,
  });

  const commentsQuery = useQuery({
    queryKey: ['post-comments', id],
    queryFn: () => getPostComments(id!),
    enabled: !!id,
  });

  useDocumentTitle(
    postQuery.data?.title || postQuery.data?.content?.slice(0, 50) || t('community.post')
  );

  const post = postQuery.data;
  const comments = commentsQuery.data || [];

  // Right panel: author card + basic stats for the post
  useEffect(() => {
    if (!post) {
      setRightPanelContent(null);
      setRightPanelOpen(false);
      return;
    }
    const authorInitial = (post.author.nickname || '?')[0]?.toUpperCase();
    const panel = (
      <div className="space-y-3 p-3 pt-4">
        <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border-0 bg-surface-subtle overflow-hidden p-4">
          <div className="flex items-center gap-3">
            <Avatar
              className="h-10 w-10 cursor-pointer"
              onClick={() => navigate(getProfilePath(realmSlug, String(post.author.id)))}
            >
              <AvatarImage
                src={normalizeR2Url(post.author.avatar_url || '') ?? undefined}
                alt={post.author.nickname}
              />
              <AvatarFallback>{authorInitial}</AvatarFallback>
            </Avatar>
            <div>
              <button
                type="button"
                className="text-sm font-medium hover:underline"
                onClick={() => navigate(getProfilePath(realmSlug, String(post.author.id)))}
              >
                {post.author.nickname || post.author.tag || 'User'}
              </button>
              <p className="text-xs text-muted-foreground">
                {timeAgo(post.published_at, t)}
                {post.edited_at && (
                  <>
                    <span className="text-muted-foreground/70"> · </span>
                    <span className="text-muted-foreground/70">{t('channel.edited')}</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground border-t border-border/50 pt-3">
            <span className="flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {comments.length}
            </span>
          </div>
          {user && String((user as unknown as Record<string, unknown>).id) !== post.author_id && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full gap-1.5 text-destructive hover:text-destructive"
              onClick={() => {
                setReportTarget({
                  type: 'post',
                  id: post.id,
                  label: post.title || post.content?.slice(0, 80) || undefined,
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
  }, [post, comments.length, realmSlug, navigate, t, user, setRightPanelContent, setRightPanelOpen, setReportTarget, setReportOpen]);

  const handleReaction = async (code: string) => {
    if (!user || !post || isReacting) return;
    setIsReacting(true);
    try {
      const result = await reactToPost(post.id, code);
      queryClient.setQueryData(['post', id], (old: Post | undefined) => {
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
    } finally {
      setIsReacting(false);
    }
  };

  const handleComment = async () => {
    if (!commentText.trim() || !user || !id || !post || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await createPostComment(id, commentText.trim());
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['post-comments', id] });
      if (post.channel_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.postsChannel(post.channel_id) });
      }
    } catch {
      // silently fail
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!post) return;
    try {
      await deletePostComment(commentId);
      queryClient.invalidateQueries({ queryKey: ['post-comments', id] });
      if (post.channel_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.postsChannel(post.channel_id) });
      }
    } catch {
      // silently fail
    }
  };

  if (postQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
          <Skeleton className="mb-4 h-8 w-48" />
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="flex gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-24 w-full" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <p className="text-center text-muted-foreground">{t('common.notFound')}</p>
      </div>
    );
  }

  const isPostAuthor =
    user && String((user as unknown as Record<string, unknown>).id) === post.author_id;
  const authorInitial = (post.author.nickname || '?')[0]?.toUpperCase();

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        {/* Post */}
        <Card>
          <CardContent className="p-6">
            {/* Author */}
            <div className="mb-4 flex items-center gap-3">
              <Avatar
                className="h-10 w-10 cursor-pointer"
                onClick={() => navigate(getProfilePath(realmSlug, String(post.author.id)))}
              >
                <AvatarImage
                  src={normalizeR2Url(post.author.avatar_url || '') ?? undefined}
                  alt={post.author.nickname}
                />
                <AvatarFallback>{authorInitial}</AvatarFallback>
              </Avatar>
              <div>
                <button
                  className="text-sm font-medium hover:underline"
                  onClick={() => navigate(getProfilePath(realmSlug, String(post.author.id)))}
                >
                  {post.author.nickname || post.author.tag || 'User'}
                </button>
                <p className="text-xs text-muted-foreground">
                  {timeAgo(post.published_at, t)}
                  {post.edited_at && (
                    <>
                      <span className="text-muted-foreground/70"> · </span>
                      <span className="text-muted-foreground/70">{t('channel.edited')}</span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Title */}
            {post.title && (
              <h1 className="mb-3 text-xl font-bold">{post.title}</h1>
            )}

            {/* Content */}
            <div className="mb-4 whitespace-pre-wrap text-sm leading-relaxed">
              {post.content}
            </div>

            {/* Image */}
            {post.image_url && (
              <div className="mb-4 overflow-hidden rounded-lg">
                <img
                  src={normalizeR2Url(post.image_url || '') ?? undefined}
                  alt=""
                  className="max-h-96 w-full object-cover"
                />
              </div>
            )}

            {/* Tags */}
            {post.tags.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="cursor-pointer text-xs"
                    onClick={() => navigate(`${communityBase}/posts?tag=${tag}`)}
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-1 border-t pt-3 flex-wrap">
              <ReactionBar
                userReaction={post.user_reaction ?? null}
                reactionCounts={post.reaction_counts}
                onReact={handleReaction}
                disabled={!user || isReacting}
              />
              <Button variant="ghost" size="sm" className="gap-1.5">
                <MessageCircle className="h-4 w-4" />
                {comments.length}
              </Button>
              <div className="flex-1" />
              {user && !isPostAuthor && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-destructive"
                  onClick={() => {
                    setReportTarget({
                      type: 'post',
                      id: post.id,
                      label: post.title || post.content?.slice(0, 80) || undefined,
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

        {/* Comments */}
        <div className="mt-6">
          <h2 className="mb-4 text-lg font-semibold">
            {t('community.comments')} ({comments.length})
          </h2>

          {/* Comment form */}
          {user ? (
            <Card className="mb-4">
              <CardContent className="p-4">
                <div className="flex gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarImage
                      src={normalizeR2Url(
                        ((user as unknown as Record<string, unknown>).avatar_url as string) || ''
                      ) ?? undefined}
                    />
                    <AvatarFallback className="text-xs">
                      {(((user as unknown as Record<string, unknown>).nickname as string) || '?')[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <textarea
                      className="w-full resize-none border-0 bg-transparent text-sm placeholder:text-muted-foreground/60 focus:outline-none"
                      placeholder={t('community.writeComment')}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      rows={2}
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        className="h-7 gap-1 px-2.5 text-xs"
                        disabled={!commentText.trim() || isSubmitting}
                        onClick={handleComment}
                      >
                        {isSubmitting ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Send className="h-3 w-3" />
                        )}
                        {t('common.send')}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="mb-4 border-dashed">
              <CardContent className="flex items-center justify-center py-6">
                <Button variant="outline" size="sm" onClick={() => navigate('/auth')}>
                  {t('community.loginToComment')}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Comments list */}
          <div className="space-y-3">
            {comments.map((comment) => {
              const cAuthorInitial = (comment.author.nickname || '?')[0]?.toUpperCase();
              const isOwn = user && String((user as unknown as Record<string, unknown>).id) === comment.author_id;
              return (
                <Card key={comment.id}>
                  <CardContent className="p-4">
                    <div className="flex gap-3">
                      <Avatar
                        className="h-7 w-7 cursor-pointer"
                        onClick={() => navigate(getProfilePath(realmSlug, String(comment.author.id)))}
                      >
                        <AvatarImage
                          src={normalizeR2Url(comment.author.avatar_url || '') ?? undefined}
                          alt={comment.author.nickname}
                        />
                        <AvatarFallback className="text-[10px]">{cAuthorInitial}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center gap-2">
                          <button
                            className="text-xs font-medium hover:underline"
                            onClick={() => navigate(getProfilePath(realmSlug, String(comment.author.id)))}
                          >
                            {comment.author.nickname || 'User'}
                          </button>
                          <span className="text-xs text-muted-foreground">
                            {timeAgo(comment.created_at, t)}
                            {comment.edited_at && (
                              <>
                                <span className="text-muted-foreground/70"> · </span>
                                <span className="text-muted-foreground/70">{t('channel.edited')}</span>
                              </>
                            )}
                          </span>
                          {isOwn && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="ml-auto h-6 w-6"
                              onClick={() => handleDeleteComment(comment.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap text-sm">{comment.content}</p>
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
