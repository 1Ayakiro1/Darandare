/**
 * Hub widget: trending articles (compact list + link to full stats).
 */
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Fire, CaretRight } from '@phosphor-icons/react';
import { useTranslation } from '@/hooks/useTranslation';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { getTrendingArticles } from '@/api/articles';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { normalizeR2Url } from '@/lib/r2-url-helper';

// Helper to extract first image from BlockNote blocks
function extractFirstImageFromBlocks(blocks: any[] | undefined | null): string | null {
  if (!blocks || !Array.isArray(blocks)) return null;
  
  for (const block of blocks) {
    if (block.type === 'image' && block.props?.url) {
      return block.props.url;
    }
    if (block.children && Array.isArray(block.children)) {
      const found = extractFirstImageFromBlocks(block.children);
      if (found) return found;
    }
  }
  return null;
}

export function HubTrendingArticles() {
  const { t } = useTranslation();
  const communityBase = useCommunityBasePath();
  
  // Fetching top 2 trending articles
  const { data: articles, isLoading, isError } = useQuery({
    queryKey: ['trending-articles', 'week', 2],
    queryFn: () => getTrendingArticles(undefined, 2, 'week'),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const trendingArticles = articles ?? [];

  if (isError) {
    return null;
  }

  if (isLoading) {
    return <Skeleton className="h-[200px] w-full rounded-[var(--radius-lg)]" />;
  }

  if (trendingArticles.length === 0) return null;

  return (
    <div className="flex flex-col gap-4 h-full">
      {trendingArticles.map((article: any, index: number) => {
        let extractedImage = null;
        if (!article.coverUrl) {
          try {
            const content = article.content;
            if (content && typeof content === 'object' && content.format === 'blocknote') {
              extractedImage = extractFirstImageFromBlocks(content.blocks);
            }
          } catch (e) {
            // ignore
          }
        }
      
        const imageUrl = article.coverUrl 
          ? normalizeR2Url(article.coverUrl) 
          : extractedImage 
            ? normalizeR2Url(extractedImage)
            : 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=800&h=400';
        
        return (
          <Link
            key={article.id}
            to={`${communityBase}/articles/${article.id}`}
            className={cn(
              "flex flex-col sm:flex-row h-full sm:h-[140px] rounded-[var(--radius-lg)] border border-border/50 overflow-hidden",
              "relative group bg-surface-subtle transition-all duration-200 hover:border-primary/50 hover:bg-surface-hover/40 shadow-sm"
            )}
            aria-label={article.title as string}
          >
            {/* Background Image (left side on desktop) */}
            <div className="w-full sm:w-1/3 h-32 sm:h-full relative shrink-0 overflow-hidden">
              <img 
                src={imageUrl} 
                alt={article.title} 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {index === 0 && (
                <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-[var(--radius-full)] bg-primary/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground backdrop-blur-md">
                  <Fire weight="fill" size={12} />
                  Trending #1
                </div>
              )}
            </div>

            {/* Content (right side on desktop) */}
            <div className="flex flex-col justify-center p-4 flex-1 min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-foreground mb-1.5 leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                {article.title}
              </h3>
              <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                {article.excerpt || 'Трендовая статья за эту неделю. Присоединяйтесь к обсуждению и делитесь своим мнением.'}
              </p>
              
              <div className="mt-auto flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    {article.views?.toLocaleString() ?? 0} {t('common.views', { defaultValue: 'views' })}
                  </span>
                <CaretRight className="text-muted-foreground group-hover:text-primary transition-colors" size={16} />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
