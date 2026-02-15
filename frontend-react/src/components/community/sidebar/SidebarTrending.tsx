/**
 * Trending articles sidebar block.
 * Self-contained with its own useQuery.
 */
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';
import { getTrendingArticles } from '@/api/articles';
import { USE_SIDEBAR_MOCK, MOCK_TRENDING_ARTICLES } from '@/data/mockSidebar';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

export function SidebarTrending() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const { data: trendingRaw = [], isLoading } = useQuery({
    queryKey: ['trending-articles-snapshot', 'week', user?.id],
    queryFn: () =>
      getTrendingArticles(user?.id ? String(user.id) : undefined, 20, 'week'),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const trending = USE_SIDEBAR_MOCK ? MOCK_TRENDING_ARTICLES : trendingRaw;
  const sorted = [...trending].sort(
    (a, b) => (b.views ?? 0) - (a.views ?? 0)
  );

  return (
    <SidebarCard>
      <SidebarCardHeader
        title={t('home.trending.title')}
        action={
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
            onClick={() => navigate('/trending')}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        }
      />
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="w-full rounded-[var(--radius-md)] px-3 py-2.5">
              <div className="flex-1 space-y-1.5 min-w-0">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <div className="flex items-center gap-2 pt-0.5">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-3 rounded-full shrink-0" />
                  <Skeleton className="h-3 w-12" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 bg-surface-subtle py-8 text-center">
          <p className="text-xs text-muted-foreground">{t('home.trending.nothingYet')}</p>
        </div>
      ) : (
        <div className="space-y-1">
          {sorted.slice(0, 5).map((article) => (
            <button
              key={article.id}
              type="button"
              className="group w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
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
                  {article.views?.toLocaleString?.() ?? 0}{' '}
                  <span className="hidden sm:inline">{t('home.trending.views')}</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </SidebarCard>
  );
}
