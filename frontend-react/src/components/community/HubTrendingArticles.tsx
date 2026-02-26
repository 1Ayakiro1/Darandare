/**
 * Hub widget: trending articles (compact list + link to full stats).
 */
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { getTrendingArticles } from '@/api/articles';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const LIMIT = 5;

export function HubTrendingArticles() {
  const { t } = useTranslation();
  const communityBase = useCommunityBasePath();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['trending-articles', 'week', LIMIT],
    queryFn: () => getTrendingArticles(undefined, LIMIT, 'week'),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const articles = data ?? [];

  if (isError) {
    return (
      <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.trendingArticles')}>
        <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.trendingArticles')}</h3>
        <p className="text-sm text-muted-foreground">{t('common.error')}</p>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.trendingArticles')}>
        <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.trendingArticles')}</h3>
        <ul className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i}>
              <Skeleton className="h-5 w-full" />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.trendingArticles')}>
      <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.trendingArticles')}</h3>
      {articles.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : (
        <>
          <ul className="space-y-1">
            {articles.map((a) => (
              <li key={a.id}>
                <Link
                  to={`${communityBase}/articles/${a.id}`}
                  className={cn(
                    'block truncate text-sm text-foreground hover:text-primary hover:underline',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-1 -mx-1'
                  )}
                >
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to={`${communityBase}/articles/trending`}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden />
            {t('communityHub.widgets.viewAllTrending')}
          </Link>
        </>
      )}
    </section>
  );
}
