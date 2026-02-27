/**
 * Hub widget: recent discussions (compact list + link to all).
 */
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm';
import { getDiscussions } from '@/api/discussions';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const LIMIT = 5;

export function HubRecentDiscussions() {
  const { t } = useTranslation();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['discussions', 'newest', LIMIT, realmId ?? ''],
    queryFn: () => getDiscussions({ sort: 'newest', limit: LIMIT, realmId: realmId ?? undefined }),
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  if (isError) {
    return (
      <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.recentDiscussions')}>
        <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.recentDiscussions')}</h3>
        <p className="text-sm text-muted-foreground">{t('common.error')}</p>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.recentDiscussions')}>
        <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.recentDiscussions')}</h3>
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

  const discussions = data?.discussions ?? [];

  return (
    <section className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4" aria-label={t('communityHub.widgets.recentDiscussions')}>
      <h3 className="text-sm font-semibold text-foreground mb-3">{t('communityHub.widgets.recentDiscussions')}</h3>
      {discussions.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('discussions.empty')}</p>
      ) : (
        <>
          <ul className="space-y-1">
            {discussions.map((d) => (
              <li key={d.id}>
                <Link
                  to={`${communityBase}/discussions/${d.id}`}
                  className={cn(
                    'block truncate text-sm text-foreground hover:text-primary hover:underline',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-1 -mx-1'
                  )}
                >
                  {d.title}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to={`${communityBase}/discussions`}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden />
            {t('communityHub.widgets.viewAllDiscussions')}
          </Link>
        </>
      )}
    </section>
  );
}
