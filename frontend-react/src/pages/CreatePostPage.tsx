/**
 * Create post entry: choose a blog (or redirect if only one), then open BlogPage with post editor.
 * Shows only blogs where the user is owner or editor (getBlogsWhereUserCanPublish).
 */
import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router';
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm';
import { useQuery } from '@tanstack/react-query';
import { getBlogsWhereUserCanPublish } from '@/api/blogs';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getR2ImageSrc } from '@/lib/r2-url-helper';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const cardStyle = 'border-0 shadow-none bg-surface-subtle';
const blogItemClass =
  'flex min-w-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 min-h-[40px] text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-foreground';

export default function CreatePostPage() {
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const { t } = useTranslation();

  const blogsQuery = useQuery({
    queryKey: ['blogs-where-can-publish', realmId ?? ''],
    queryFn: () => getBlogsWhereUserCanPublish(realmId ?? undefined),
    staleTime: 60 * 1000,
  });

  const blogs = blogsQuery.data ?? [];

  useDocumentTitle(t('createPost.title'));

  // Single blog: go straight to it with openPostEditor
  useEffect(() => {
    if (blogsQuery.isLoading || blogsQuery.isError) return;
    if (blogs.length === 1) {
      navigate(`${communityBase}/blogs/${blogs[0].slug}`, {
        replace: true,
        state: { openPostEditor: true },
      });
    }
  }, [blogs.length, blogsQuery.isError, blogsQuery.isLoading, communityBase, navigate, blogs]);

  if (blogsQuery.isLoading) {
    return (
      <main id="main" className="container py-6 px-4 sm:px-6">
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
      <main id="main" className="container py-6 px-4 sm:px-6">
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

  // Redirect for single blog is done in useEffect; if we still render, we have 2+ blogs
  if (blogs.length === 1) {
    return null;
  }

  return (
    <main id="main" className="container py-6 px-4 sm:px-6">
      <Card className={cn(cardStyle, 'rounded-[var(--radius-md)]')}>
        <CardContent className="p-6">
          <h1 className="text-lg font-semibold mb-1">{t('createPost.chooseBlog')}</h1>
          <p className="text-sm text-muted-foreground mb-4">{t('createPost.hint')}</p>
          <ul className="flex flex-col gap-0.5">
            {blogs.map((blog) => (
              <li key={blog.id}>
                <Link
                  to={`${communityBase}/blogs/${blog.slug}`}
                  state={{ openPostEditor: true }}
                  replace
                  className={blogItemClass}
                  title={blog.name}
                >
                  <Avatar className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)]">
                    <AvatarImage
                      src={getR2ImageSrc(blog.avatar_url ?? '') ?? blog.avatar_url ?? undefined}
                      alt=""
                    />
                    <AvatarFallback className="rounded-[var(--radius-sm)] text-xs font-medium" aria-hidden>
                      {blog.name.slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{blog.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
