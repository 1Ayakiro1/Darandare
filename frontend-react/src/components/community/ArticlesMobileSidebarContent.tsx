/**
 * Mobile horizontal sidebar content for Articles page.
 * Renders 3 cards: Trending, Top Authors, Tags.
 */
import { useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MobileHorizontalSidebar, MobileSidebarCard } from './MobileHorizontalSidebar';
import { MobileSidebarMyHubs } from './MobileSidebarMyHubs';
import { ScrollableWithVerticalFade } from '@/components/ScrollableWithVerticalFade';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Article } from '@/types/article';

function authorDisplay(a: { tag?: string; nickname?: string; username?: string } | null | undefined): string {
  if (!a) return '—';
  return (a.tag || a.nickname || a.username || '—').trim() || '—';
}

function getAuthorBanner(author: Article['author'] | null | undefined): string | null {
  if (!author) return null;
  return (
    (author as { coverImageUrl?: string }).coverImageUrl ??
    (author as { coverImage?: string }).coverImage ??
    (author as { cover_image?: string }).cover_image ??
    (author as { cover_url?: string }).cover_url ??
    (author as { banner_url?: string }).banner_url ??
    null
  );
}

type TopAuthor = { author: Article['author']; score: number };

interface ArticlesMobileSidebarContentProps {
  sortedTrending: Article[];
  topAuthors: TopAuthor[];
  sidebarLoadingTrending: boolean;
  sidebarLoadingTrendingAuthors: boolean;
  popularTags: string[];
  selectedTags: string[];
  onTagClick: (tag: string) => void;
  limitAuthors?: number;
  limitTrending?: number;
}

export function ArticlesMobileSidebarContent({
  sortedTrending,
  topAuthors,
  sidebarLoadingTrending,
  sidebarLoadingTrendingAuthors,
  popularTags,
  selectedTags,
  onTagClick,
  limitAuthors = 5,
  limitTrending = 5,
}: ArticlesMobileSidebarContentProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();

  return (
    <MobileHorizontalSidebar>
      {/* My Hubs Card */}
      <MobileSidebarMyHubs />
      {/* Trending Card */}
      <MobileSidebarCard>
        <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('home.trending.title')}</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
            onClick={() => navigate('/trending')}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {sidebarLoadingTrending ? (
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
        ) : sortedTrending.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 bg-surface-subtle py-8 text-center">
            <p className="text-xs text-muted-foreground">{t('home.trending.nothingYet')}</p>
          </div>
        ) : sortedTrending.slice(0, limitTrending).length > 2 ? (
          <ScrollableWithVerticalFade>
            <div className="space-y-1">
              {sortedTrending.slice(0, limitTrending).map((article) => (
                <button
                  key={article.id}
                  type="button"
                  className="group w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  onClick={() => navigate(`${communityBase}/articles/${article.id}`)}
                >
                  <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                    {article.title}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                    <span className="truncate max-w-[100px]">
                      {article.author?.nickname || article.author?.username}
                    </span>
                    <span className="text-border shrink-0">•</span>
                    <span className="shrink-0">
                      {article.views?.toLocaleString?.() ?? 0} {t('home.trending.views')}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </ScrollableWithVerticalFade>
        ) : (
          <div className="space-y-1">
            {sortedTrending.slice(0, limitTrending).map((article) => (
              <button
                key={article.id}
                type="button"
                className="group w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                onClick={() => navigate(`${communityBase}/articles/${article.id}`)}
              >
                <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                  {article.title}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                  <span className="truncate max-w-[100px]">
                    {article.author?.nickname || article.author?.username}
                  </span>
                  <span className="text-border shrink-0">•</span>
                  <span className="shrink-0">
                    {article.views?.toLocaleString?.() ?? 0} {t('home.trending.views')}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </MobileSidebarCard>

      {/* Top Authors Card */}
      {(topAuthors.length > 0 || sidebarLoadingTrending || sidebarLoadingTrendingAuthors) && (
        <MobileSidebarCard>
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
          {sidebarLoadingTrending || sidebarLoadingTrendingAuthors ? (
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-2">
                  <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)] shrink-0" />
                  <div className="flex-1 min-w-0 space-y-1">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-2.5 w-10" />
                  </div>
                </div>
              ))}
            </div>
          ) : topAuthors.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">{t('home.trending.nothingYet')}</p>
          ) : topAuthors.slice(0, limitAuthors).length > 2 ? (
            <ScrollableWithVerticalFade>
              <ul className="space-y-1" role="list">
                {topAuthors.slice(0, limitAuthors).map(({ author, score }, idx) => (
                  <TopAuthorItem key={author?.uuid ?? author?.id ?? idx} author={author} score={score} />
                ))}
              </ul>
            </ScrollableWithVerticalFade>
          ) : (
            <ul className="space-y-1" role="list">
              {topAuthors.slice(0, limitAuthors).map(({ author, score }, idx) => (
                <TopAuthorItem key={author?.uuid ?? author?.id ?? idx} author={author} score={score} />
              ))}
            </ul>
          )}
        </MobileSidebarCard>
      )}

      {/* Tags Card */}
      <MobileSidebarCard>
        <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('home.tags.title')}</span>
        </div>
        <div className="flex flex-wrap gap-2 content-start">
          {popularTags.slice(0, 8).map((tag) => {
            const isActive = selectedTags.includes(tag);
            return (
              <Badge
                key={tag}
                variant="secondary"
                className={cn(
                  'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors shrink-0',
                  isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-primary/10 text-primary hover:bg-primary/15'
                )}
                onClick={() => onTagClick(tag)}
                aria-pressed={isActive}
              >
                {tag}
              </Badge>
            );
          })}
        </div>
      </MobileSidebarCard>
    </MobileHorizontalSidebar>
  );
}

function TopAuthorItem({
  author,
  score,
}: {
  author: Article['author'];
  score: number;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const realmSlug = useRealmSlugOrDefault();
  const id = author?.uuid ?? author?.id;
  const initial = authorDisplay(author) === '—' ? '?' : authorDisplay(author).slice(0, 1).toUpperCase();
  const bannerUrl = getAuthorBanner(author);
  const bannerSrc = bannerUrl ? normalizeR2Url(bannerUrl) : null;

  return (
    <li>
      <button
        type="button"
        className="group relative w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50 overflow-hidden min-h-[52px]"
        onClick={() => id && navigate(getProfilePath(realmSlug, String(id)))}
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
            <AvatarImage src={author?.avatar ?? undefined} alt="" />
            <AvatarFallback className="text-xs bg-surface-subtle">{initial}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
              {authorDisplay(author)}
            </p>
            <p className="text-xs text-muted-foreground">
              {score.toLocaleString()} {t('trending.topAuthors.points')}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary transition-colors" />
        </span>
      </button>
    </li>
  );
}
