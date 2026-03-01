/**
 * Hub widget: bookmarks / continue reading (for logged-in users only).
 */
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Bookmark } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { getBookmarks } from '@/api/bookmarks';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const LIMIT = 3;

export function HubBookmarksPreview() {
  const { t } = useTranslation();
  const communityBase = useCommunityBasePath();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['bookmarks-preview', LIMIT],
    queryFn: () => getBookmarks(0, LIMIT),
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: false,
  });

  if (isError) {
    return (
      <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.bookmarks')}>
        <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.bookmarks')}</h3>
        <p className="text-sm text-muted-foreground">{t('common.error')}</p>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.bookmarks')}>
        <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.bookmarks')}</h3>
        <ul className="space-y-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <li key={i}>
              <Skeleton className="h-5 w-full" />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const bookmarks = data ?? [];

  return (
    <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.bookmarks')}>
      <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.bookmarks')}</h3>
      {bookmarks.length === 0 ? (
        <>
          <p className="text-sm text-muted-foreground">{t('communityHub.widgets.noBookmarks')}</p>
          <Link
            to={`${communityBase}/articles`}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
          >
            {t('communityHub.widgets.viewFeed')}
          </Link>
        </>
      ) : (
        <>
          <ul className="space-y-1">
            {bookmarks.map((b) => (
              <li key={b.id}>
                <Link
                  to={`${communityBase}/articles/${b.article.id}`}
                  className={cn(
                    'block truncate text-sm text-foreground hover:text-primary hover:underline',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-1 -mx-1'
                  )}
                >
                  {b.article.title}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to={`${communityBase}/reading-list`}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden />
            {t('communityHub.widgets.viewAllBookmarks')}
          </Link>
        </>
      )}
    </section>
  );
}
