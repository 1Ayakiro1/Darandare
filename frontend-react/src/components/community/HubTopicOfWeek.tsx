import { Link } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { Star, Fire } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { getTrendingArticles } from '@/api/articles'
import { Skeleton } from '@/components/ui/skeleton'
import { normalizeR2Url } from '@/lib/r2-url-helper'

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

export function HubTopicOfWeek() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  
  const { data: articles, isLoading, isError } = useQuery({
    queryKey: ['trending-articles', 'week', 1],
    queryFn: () => getTrendingArticles(undefined, 1, 'week'),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const topArticle = articles?.[0]

  if (isLoading) {
    return <Skeleton className="h-full min-h-[300px] w-full rounded-[var(--radius-lg)]" />
  }

  if (isError || !topArticle) {
    return null
  }

  // Try to find image: 1. coverUrl, 2. first image in content, 3. fallback
  let extractedImage = null;
  if (!topArticle.coverUrl) {
    try {
      const content = topArticle.content;
      if (content && typeof content === 'object' && content.format === 'blocknote') {
        extractedImage = extractFirstImageFromBlocks(content.blocks);
      }
    } catch (e) {
      // ignore
    }
  }

  const finalImageUrl = topArticle.coverUrl 
    ? normalizeR2Url(topArticle.coverUrl) 
    : extractedImage 
      ? normalizeR2Url(extractedImage)
      : 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=800&h=400'

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border border-border/50 overflow-hidden",
        "relative group min-h-[300px] transition-all duration-200 hover:border-primary/50 shadow-md"
      )}
      aria-label="Topic of the Week"
    >
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src={finalImageUrl as string} 
          alt={topArticle.title as string} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      </div>

      <div className="relative z-10 flex flex-col h-full justify-between p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-primary/90 px-3 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-md">
            <Star weight="fill" size={14} />
            {t('communityHub.widgets.topicOfWeek')}
          </span>
        </div>

        <div className="mt-auto pt-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 leading-tight line-clamp-2">
            {topArticle.title}
          </h2>
          <p className="text-sm text-white/80 line-clamp-2 mb-4 max-w-[90%]">
            {topArticle.excerpt || t('communityHub.widgets.trendingArticles')}
          </p>
          
          <div className="flex items-center gap-4">
            <Link
              to={`${communityBase}/articles/${topArticle.id}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-white hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-[var(--radius-sm)] w-fit"
            >
              <Fire className="text-primary" weight="fill" />
              {t('common.continueReading')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
