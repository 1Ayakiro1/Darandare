/**
 * Top authors sidebar block.
 * Self-contained with its own useQuery.
 */
import { useNavigate } from 'react-router';
import { useRealmSlugOrDefault } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { useQuery } from '@tanstack/react-query';
import { CaretRight } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useTranslation } from '@/hooks/useTranslation';
import { getTrendingAuthors, type TrendingPeriod } from '@/api/articles';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

/** Display name: tag -> nickname -> username. */
function authorName(a: Record<string, unknown> | null): string {
  if (!a) return '—';
  return (
    String(a.tag || a.username || '—').trim() || '—'
  );
}

/** Banner URL from author profile. */
function authorBanner(a: Record<string, unknown> | null): string | null {
  if (!a) return null;
  return (
    (a.coverImageUrl as string) ??
    (a.coverImage as string) ??
    (a.cover_image as string) ??
    (a.cover_url as string) ??
    (a.banner_url as string) ??
    null
  );
}

const DEFAULT_TOP_AUTHORS_PERIOD: TrendingPeriod = 'week';

interface SidebarTopAuthorsProps {
  /** Hide the "go to trending" action (e.g. when already on the leaderboard page). */
  hideAction?: boolean;
  /** Period for trending data. When provided (e.g. from TrendingPage), data is fetched and cached per period. */
  period?: TrendingPeriod;
}

export function SidebarTopAuthors({ hideAction, period = DEFAULT_TOP_AUTHORS_PERIOD }: SidebarTopAuthorsProps = {}) {
  const navigate = useNavigate();
  const realmSlug = useRealmSlugOrDefault();
  const { t } = useTranslation();

  const { data: authorsDataRaw = [], isLoading } = useQuery({
    queryKey: ['trending-authors-snapshot', period],
    queryFn: () => getTrendingAuthors(period, 10),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const authorsData = authorsDataRaw.slice(0, 10);

  if (!isLoading && authorsData.length === 0) return null;

  return (
    <SidebarCard>
      <SidebarCardHeader
        title={t('trending.topAuthors.title')}
        action={
          hideAction ? undefined : (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
              onClick={() => navigate('/trending')}
            >
              <CaretRight size={14} />
            </Button>
          )
        }
      />
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-2">
              <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)] shrink-0" />
              <div className="flex-1 min-w-0 space-y-1">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-2.5 w-10" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="space-y-1" role="list">
          {authorsData.map(({ author, score }, idx) => {
            const raw = author as unknown as Record<string, unknown>;
            const id = (raw?.uuid ?? raw?.id) as string | undefined;
            const name = authorName(raw);
            const initial = name === '—' ? '?' : name.slice(0, 1).toUpperCase();
            const banner = authorBanner(raw);
            const bannerSrc = banner ? normalizeR2Url(banner) : null;
            return (
              <li key={id ?? idx}>
                <button
                  type="button"
                  className="group relative w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50 overflow-hidden min-h-[52px]"
                  onClick={() => id && navigate(getProfilePath(realmSlug, id))}
                >
                  {bannerSrc && (
                    <span
                      className="absolute inset-0 bg-cover bg-center opacity-20 group-hover:opacity-30 transition-opacity"
                      style={{ backgroundImage: `url(${bannerSrc})` }}
                      aria-hidden
                    />
                  )}
                  <span className="relative z-0 flex items-center gap-3 w-full min-w-0">
                    <Avatar className="h-8 w-8 shrink-0 ring-2 ring-background/80">
                      <AvatarImage
                        src={(raw?.avatar_url as string) ? normalizeR2Url(raw?.avatar_url as string) ?? undefined : undefined}
                        alt=""
                      />
                      <AvatarFallback className="text-xs bg-surface-subtle">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                        {name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {score.toLocaleString()} {t('trending.topAuthors.points')}
                      </p>
                    </div>
                    <CaretRight size={16} className="shrink-0 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </SidebarCard>
  );
}
