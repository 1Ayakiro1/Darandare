/**
 * Mobile horizontal scrollable sidebar for Posts and Discussions pages.
 * Matches the pattern from HomePage's mobile sidebar.
 */
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';
import { getTrendingArticles, getTrendingAuthors } from '@/api/articles';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import { cn } from '@/lib/utils';

function authorName(a: Record<string, unknown> | null): string {
  if (!a) return '—';
  return String(a.tag || a.nickname || a.username || '—').trim() || '—';
}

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

interface MobileHorizontalSidebarProps {
  /** Tags to display in the tags card */
  tags?: string[];
  selectedTags?: string[];
  onTagClick?: (tag: string) => void;
}

export function MobileHorizontalSidebar({
  tags = [],
  selectedTags = [],
  onTagClick,
}: MobileHorizontalSidebarProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const { data: trending = [], isLoading: loadingTrending } = useQuery({
    queryKey: ['trending-articles-snapshot', 'week', user?.id],
    queryFn: () => getTrendingArticles(user?.id ? String(user.id) : undefined, 20, 'week'),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const { data: authorsData = [], isLoading: loadingAuthors } = useQuery({
    queryKey: ['trending-authors-snapshot', 'week'],
    queryFn: () => getTrendingAuthors('week', 5),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const sorted = [...trending].sort((a, b) => (b.views ?? 0) - (a.views ?? 0));

  return (
    <div className="relative">
      <div className="flex h-[13rem] gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide items-stretch">
        {/* Trending Card */}
        <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
          <div className="p-4 flex flex-col flex-1 min-h-0">
            <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
              <span className="text-sm font-semibold text-foreground">
                {t('home.trending.title')}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                onClick={() => navigate('/trending')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            {loadingTrending ? (
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="rounded-[var(--radius-md)] p-2.5 space-y-1.5">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-4/5" />
                    <div className="flex gap-2 pt-0.5">
                      <Skeleton className="h-3 w-14" />
                      <Skeleton className="h-3 w-10" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sorted.length === 0 ? (
              <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 py-8 text-center">
                <p className="text-xs text-muted-foreground">{t('home.trending.nothingYet')}</p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto space-y-1">
                {sorted.slice(0, 5).map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    className="group w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover"
                    onClick={() => navigate(`/community/articles/${article.id}`)}
                  >
                    <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                      {article.title}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                      <span className="truncate max-w-[100px]">
                        {article.author?.nickname || article.author?.username}
                      </span>
                      <span className="text-border shrink-0">&bull;</span>
                      <span className="shrink-0">
                        {article.views?.toLocaleString?.() ?? 0} {t('home.trending.views')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Top Authors Card */}
        {(authorsData.length > 0 || loadingAuthors) && (
          <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
            <div className="p-4 flex flex-col flex-1 min-h-0">
              <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
                <span className="text-sm font-semibold text-foreground truncate">
                  {t('trending.topAuthors.title')}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                  onClick={() => navigate('/trending')}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              {loadingAuthors ? (
                <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-2"
                    >
                      <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)] shrink-0" />
                      <div className="flex-1 min-w-0 space-y-1">
                        <Skeleton className="h-3 w-16" />
                        <Skeleton className="h-2.5 w-10" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <ul className="space-y-1" role="list">
                    {authorsData.slice(0, 5).map(({ author, score }, idx) => {
                      const raw = author as unknown as Record<string, unknown>;
                      const id = (raw?.uuid ?? raw?.id) as string | undefined;
                      const name = authorName(raw);
                      const initial =
                        name === '—' ? '?' : name.slice(0, 1).toUpperCase();
                      const banner = authorBanner(raw);
                      const bannerSrc = banner ? normalizeR2Url(banner) : null;
                      return (
                        <li key={id ?? idx}>
                          <button
                            type="button"
                            className="group relative w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover overflow-hidden min-h-[44px]"
                            onClick={() => id && navigate(`/profile/${id}`)}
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
                                  src={(raw?.avatar as string) ?? undefined}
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
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Popular Tags Card */}
        {tags.length > 0 && (
          <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
            <div className="p-4 flex flex-col flex-1 min-h-0">
              <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
                <span className="text-sm font-semibold text-foreground">
                  {t('home.tags.title')}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => {
                  const isActive = selectedTags.includes(tag);
                  return (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className={cn(
                        'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                          : 'bg-primary/10 text-primary hover:bg-primary/15'
                      )}
                      onClick={() => onTagClick?.(tag)}
                      aria-pressed={isActive}
                    >
                      {tag}
                    </Badge>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
