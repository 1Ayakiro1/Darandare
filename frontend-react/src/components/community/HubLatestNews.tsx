import { useTranslation } from '@/hooks/useTranslation'
import { Newspaper, ArrowRight } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { Link } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery } from '@tanstack/react-query'
import { getArticles } from '@/api/articles'

export function HubLatestNews() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()

  const { data: articlesData } = useQuery({
    queryKey: ['hub-latest-news'],
    queryFn: () => getArticles({ pageSize: 1, tags: ['news'] }),
    staleTime: 5 * 60 * 1000,
  })

  const latestNews = articlesData?.data?.[0]

  return (
    <section 
      className={cn(
        "flex flex-col justify-between h-full rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 relative overflow-hidden group min-h-[160px] shadow-sm"
      )}
      aria-label="Latest News"
    >
      <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Newspaper size={100} weight="duotone" className="text-primary" />
      </div>

      <div className="relative z-10 flex items-center gap-2 mb-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] bg-primary/20 text-primary">
          <Newspaper weight="fill" className="h-4 w-4" aria-hidden />
        </div>
        <h3 className="text-sm font-bold text-foreground">
          {t('communityHub.widgets.news.title', { defaultValue: 'Latest News' })}
        </h3>
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-end">
        {latestNews ? (
          <>
            <p className="text-sm font-medium text-foreground line-clamp-2 mb-2">
              {latestNews.title}
            </p>
            <Link
              to={`${communityBase}/articles/${latestNews.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[var(--radius-sm)] w-fit"
            >
              {t('common.continueReading', { defaultValue: 'Read more' })}
              <ArrowRight size={12} />
            </Link>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('communityHub.widgets.news.empty', { defaultValue: 'No recent news.' })}
          </p>
        )}
      </div>
    </section>
  )
}
