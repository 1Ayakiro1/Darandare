/**
 * Create post entry: choose a blog, then write the post on this page (editor in place).
 * Shows only blogs where the user is owner (getBlogsWhereUserCanPublish).
 */
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmId, useRealm } from '@/hooks/useRealm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getBlogsWhereUserCanPublish } from '@/api/blogs';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper';
import { queryKeys } from '@/lib/queryConstants';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { BlogPostEditor } from '@/components/community/BlogPostEditor';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { Blog } from '@/types/blog';

const cardStyle = 'border-0 shadow-none bg-surface-subtle';
const blogItemClass =
  'flex min-w-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 min-h-[40px] text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-foreground';

export default function CreatePostPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const realmSlug = useRealm();
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();
  const [selectedBlog, setSelectedBlog] = useState<Blog | null>(null);

  const blogsQuery = useQuery({
    queryKey: queryKeys.ownedBlogs(realmSlug ?? undefined),
    queryFn: () => getBlogsWhereUserCanPublish(realmId ?? undefined),
    staleTime: 60 * 1000,
    enabled: !!user,
  });

  const blogs = blogsQuery.data ?? [];

  useDocumentTitle(t('createPost.title'));

  if (!user) {
    return (
      <main className="container py-6 px-4 sm:px-6">
        <Card className={cn(cardStyle, 'rounded-[var(--radius-md)]')}>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
            <p className="text-lg font-medium">{t('createPost.authRequired')}</p>
            <Button
              className="mt-4 min-h-[44px] min-w-[44px]"
              onClick={() => navigate('/auth')}
            >
              {t('auth.signIn')}
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (blogsQuery.isLoading) {
    return (
      <main className="container py-6 px-4 sm:px-6">
        <Card className={cn(cardStyle, 'rounded-[var(--radius-md)]')}>
          <CardContent className="p-6">
            <Skeleton className="h-8 w-48 mb-4" />
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full rounded-md" />
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (blogs.length === 0) {
    return (
      <main className="container py-6 px-4 sm:px-6">
        <Card className={cardStyle}>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
            <p className="text-lg font-medium">{t('createPost.noBlogs')}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t('createPost.createBlogFirst')}</p>
            <Button
              className="mt-4 min-h-[44px] min-w-[44px]"
              onClick={() => navigate(`${communityBase}/blogs/create`)}
            >
              {t('createBlog.title')}
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  // Editor in place: user selected a blog, show editor on this page
  if (selectedBlog) {
    return (
      <main className="container py-6 px-4 sm:px-6">
        <BlogPostEditor
          blogId={selectedBlog.id}
          onSuccess={() => {
            setSelectedBlog(null);
            queryClient.invalidateQueries({ queryKey: queryKeys.postsBlog(selectedBlog.id) });
            queryClient.invalidateQueries({ queryKey: queryKeys.postsPrefix() });
            toast.success(t('common.success'));
          }}
          onCancel={() => setSelectedBlog(null)}
        />
      </main>
    );
  }

  // List of blogs to choose from (1 or more)
  return (
    <main className="container py-6 px-4 sm:px-6">
      <Card className={cn(cardStyle, 'rounded-[var(--radius-md)]')}>
        <CardContent className="p-6">
          <h1 className="text-lg font-semibold mb-1">{t('createPost.chooseBlog')}</h1>
          <ul className="flex flex-col gap-0.5">
            {blogs.map((blog) => (
              <li key={blog.id}>
                <button
                  type="button"
                  onClick={() => setSelectedBlog(blog)}
                  className={cn(blogItemClass, 'w-full')}
                  title={blog.name}
                >
                  <Avatar className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)]">
                    <AvatarImage
                      src={getR2ImageSrcForBlog(blog.avatar_url) ?? blog.avatar_url ?? undefined}
                      alt=""
                    />
                    <AvatarFallback className="rounded-[var(--radius-sm)] text-xs font-medium" aria-hidden>
                      {blog.name.slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{blog.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
