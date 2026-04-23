import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, useLoaderData } from 'react-router';
import { useScrollToComment } from '@/hooks/useScrollToComment';
import { useCommunityBasePath, useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import { getPost } from '@/api/posts';
import { ArticleComments } from '@/components/article-page';
import { getBlogById, subscribeToBlog, unsubscribeFromBlog, isSubscribedToBlog } from '@/api/blogs';
import { queryKeys } from '@/lib/queryConstants';
import type { Post } from '@/types/post';
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog';
import { PostCard } from '@/components/community/PostCard';
import { BlogInfoContent } from '@/components/community/BlogInfoContent';

export interface LocationStatePostDetail {
  post?: Post;
  isFromSubscribedBlog?: boolean;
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

  const loaderData = useLoaderData() as { post?: Post } | undefined;
  const loaderPost = loaderData?.post;

  const postQuery = useQuery({
    queryKey: queryKeys.post(id!, realmSlug),
    queryFn: () => getPost(id!, { realmId: realmId ?? undefined }),
    enabled: !!id && !statePost,
    initialData: !statePost && loaderPost && id === loaderPost.id ? loaderPost : undefined,
    retry: 2,
  });

  const post = statePost ? localPost : postQuery.data;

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

  useScrollToComment();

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
          isBlogOwnerOverride={isBlogOwner}
          onReport={(target) => {
            setReportTarget(target);
            setReportOpen(true);
          }}
          onDeleted={() => {
            if (post.blog_id) {
              queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(post.blog_id) });
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.postsPrefix() });
            navigate(communityBase);
          }}
        />

        {/* Comments — same module as articles */}
        <div id="comments" className="mt-6">
          <ArticleComments
            entityType="post"
            entityId={id!}
            onAuthRequired={() => navigate('/auth')}
            onCommentsChange={() => {
              queryClient.invalidateQueries({ queryKey: queryKeys.post(id!, realmSlug) })
              if (post?.blog_id) {
                queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(post.blog_id) })
              }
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
