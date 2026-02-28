import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, useLoaderData } from 'react-router';
import { useCommunityBasePath, useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Trash2,
  Send,
  Loader2,
  Flag,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import { getPost, getPostComments, createPostComment, deletePostComment } from '@/api/posts';
import { getBlogById, subscribeToBlog, unsubscribeFromBlog, isSubscribedToBlog } from '@/api/blogs';
import { queryKeys } from '@/lib/queryConstants';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Post } from '@/types/post';
import { toast } from 'sonner';
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog';
import { PostCard } from '@/components/community/PostCard';
import { BlogInfoContent } from '@/components/community/BlogInfoContent';

export interface LocationStatePostDetail {
  post?: Post;
  isFromSubscribedBlog?: boolean;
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

export default function PostDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const communityBase = useCommunityBasePath();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { setRightPanelContent, setRightPanelOpen } = useAppShell();

  const state = location.state as LocationStatePostDetail | null | undefined;
  const statePost = state?.post;
  const isFromSubscribedBlogFromState = state?.isFromSubscribedBlog;

  const [localPost, setLocalPost] = useState<Post | null>(statePost ?? null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label?: string;
  } | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loaderData = useLoaderData() as { post?: Post } | undefined;
  const loaderPost = loaderData?.post;

  const postQuery = useQuery({
    queryKey: queryKeys.post(id!, realmSlug),
    queryFn: () => getPost(id!, { realmId: realmId ?? undefined }),
    enabled: !!id && !statePost,
    initialData: !statePost && loaderPost && id === loaderPost.id ? loaderPost : undefined,
    retry: 2,
  });

  const commentsQuery = useQuery({
    queryKey: ['post-comments', id],
    queryFn: () => getPostComments(id!),
    enabled: !!id,
    retry: 2,
  });

  const post = statePost ? localPost : postQuery.data;
  const comments = commentsQuery.data || [];

  const blogQuery = useQuery({
    queryKey: ['blog', post?.blog_id],
    queryFn: () => getBlogById(post!.blog_id),
    enabled: !!post?.blog_id,
  });

  const isSubscribedQuery = useQuery({
    queryKey: ['blog-subscribed', post?.blog_id],
    queryFn: () => isSubscribedToBlog(post!.blog_id),
    enabled: !!post?.blog_id,
  });
  const isFromSubscribedBlog =
    statePost !== undefined ? (isFromSubscribedBlogFromState ?? false) : (isSubscribedQuery.data ?? false);

  const blog = blogQuery.data;
  const isSubscribed = isSubscribedQuery.data ?? false;
  const isBlogOwner = user && blog && String((user as unknown as Record<string, unknown>).id) === blog.owner_id;

  const handleSubscribe = useCallback(async () => {
    if (!blog) return;
    await subscribeToBlog(blog.id);
    queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogsPrefix() });
    queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogs(realmSlug) });
    queryClient.invalidateQueries({ queryKey: ['blog-subscribed', blog.id] });
  }, [blog, queryClient, realmSlug]);

  const handleUnsubscribe = useCallback(async () => {
    if (!blog) return;
    await unsubscribeFromBlog(blog.id);
    queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogsPrefix() });
    queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogs(realmSlug) });
    queryClient.invalidateQueries({ queryKey: ['blog-subscribed', blog.id] });
  }, [blog, queryClient, realmSlug]);

  useDocumentTitle(
    post?.title || post?.content?.slice(0, 50) || t('community.post')
  );

  // Right panel: blog info (same as BlogPage) when post has blog_id
  useEffect(() => {
    if (!post?.blog_id || !blog) {
      setRightPanelContent(null);
      setRightPanelOpen(false);
      return;
    }
    setRightPanelContent(
      <div className="space-y-3 p-3 pt-4">
        <BlogInfoContent
          blog={blog}
          realmSlug={realmSlug}
          isOwner={!!isBlogOwner}
          isSubscribed={isSubscribed}
          onSubscribe={handleSubscribe}
          onUnsubscribe={handleUnsubscribe}
          onReport={() => {
            setReportTarget({
              type: 'blog',
              id: blog.id,
              label: blog.name ?? undefined,
            });
            setReportOpen(true);
          }}
        />
      </div>
    );
    return () => {
      setRightPanelContent(null);
      setRightPanelOpen(false);
    };
  }, [post?.blog_id, blog, realmSlug, isBlogOwner, isSubscribed, handleSubscribe, handleUnsubscribe, setRightPanelContent, setRightPanelOpen, setReportTarget, setReportOpen]);

  const handlePostUpdate = (updated: Post) => {
    if (statePost) {
      setLocalPost(updated);
    } else {
      queryClient.setQueryData(queryKeys.post(id!, realmSlug), updated);
    }
    if (updated.blog_id) {
      queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(updated.blog_id) });
    }
  };

  const handleComment = async () => {
    if (!commentText.trim() || !user || !id || !post || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await createPostComment(id, commentText.trim());
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['post-comments', id] });
      const nextCount = (post.comments_count ?? 0) + 1;
      if (statePost) {
        setLocalPost((p) => (p ? { ...p, comments_count: nextCount } : null));
      } else {
        queryClient.setQueryData(queryKeys.post(id!, realmSlug), (old: Post | undefined) =>
          old ? { ...old, comments_count: nextCount } : old
        );
      }
      if (post.blog_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(post.blog_id) });
      }
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!post) return;
    try {
      await deletePostComment(commentId);
      queryClient.invalidateQueries({ queryKey: ['post-comments', id] });
      const nextCount = Math.max(0, (post.comments_count ?? 0) - 1);
      if (statePost) {
        setLocalPost((p) => (p ? { ...p, comments_count: nextCount } : null));
      } else {
        queryClient.setQueryData(queryKeys.post(id!, realmSlug), (old: Post | undefined) =>
          old ? { ...old, comments_count: nextCount } : old
        );
      }
      if (post.blog_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(post.blog_id) });
      }
    } catch {
      toast.error(t('common.error'));
    }
  };

  if (!statePost && postQuery.isLoading) {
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

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        {/* Post */}
        <PostCard
          post={post}
          isFromSubscribedBlog={isFromSubscribedBlog}
          defaultExpanded
          detailView
          onUpdate={handlePostUpdate}
        />

        {/* Comments */}
        <div id="comments" className="mt-6">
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
          {commentsQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex gap-3">
                      <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : commentsQuery.isError ? (
            <Card className="border-destructive/50">
              <CardContent className="flex flex-col items-center gap-2 py-6">
                <p className="text-sm text-muted-foreground">{t('common.error')}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => commentsQuery.refetch()}
                >
                  {t('common.retry')}
                </Button>
              </CardContent>
            </Card>
          ) : (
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
          )}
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
