import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery } from '@tanstack/react-query'
import { PencilSimple } from '@phosphor-icons/react'
import { getArticles, type ArticleSortOption } from '@/api/articles'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ArticleCardSquare } from '@/components/ArticleCardSquare'
import { AdCard } from '@/components/community/AdCard'
import { TwoColumnMasonry } from '@/components/TwoColumnMasonry'
import { Skeleton } from '@/components/ui/skeleton'
import { useTranslation } from '@/hooks/useTranslation'
import { useAdminRole } from '@/hooks/useAdminRole'
import { useThemeStore } from '@/stores/themeStore'
import { useReducedMotion } from 'motion/react'
import { useFeedAds } from '@/hooks/useFeedAds'

export default function NewsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  // Using page 1 and a larger pageSize (e.g. 100) since pagination is removed
  const [page] = useState(1)
  const pageSize = 100

  // Проверка, является ли пользователь админом
  const { isAdmin } = useAdminRole()

  const themeMotion = useThemeStore((s) => s.motion)
  const prefersReducedMotion = useReducedMotion()
  const shouldReduceMotion = prefersReducedMotion || themeMotion === 'reduced'

  const { data: articlesData, isLoading, error: articlesError } = useQuery({
    queryKey: ['articles', 'news', page, pageSize],
    queryFn: async () => {
      const result = await getArticles({
        page,
        pageSize,
        category: 'news',
        sort: 'newest' as ArticleSortOption,
      })
      // Фильтруем только статьи от админов
      // В реальности это должно делаться на сервере, но пока фильтруем на клиенте
      return result
    },
    enabled: true,
    refetchOnMount: 'always',
    staleTime: 0,
    gcTime: 30 * 60 * 1000,
  })

  const articles = articlesData?.data || []

  // Interleave ads into news feed
  const feedEntries = useFeedAds(articles, 'feed_article')

  const handleArticleClick = useCallback((articleId: string) => {
    navigate(`${communityBase}/articles/${articleId}`, { state: { fromNews: true } })
  }, [navigate, communityBase])

  const handleTagClick = (_tag: string) => {
    // В будущем можно добавить фильтрацию по тегам
  }

  const handleCreateArticle = () => {
    navigate(`${communityBase}/articles/create?category=news`)
  }

  return (
    <div className="min-h-screen bg-background">
      <main id="main" className="container max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
        {isAdmin && (
          <div className="flex items-center justify-end">
            <Button onClick={handleCreateArticle} size="sm" className="gap-2">
              <PencilSimple size={16} />
              <span className="hidden sm:inline">{t('news.createArticle') || 'Create Article'}</span>
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: pageSize }).map((_, i) => (
              <Card key={i} className="border-border/60 bg-surface-subtle">
                <Skeleton className="aspect-video w-full rounded-none" />
                <div className="p-6 space-y-4">
                  <Skeleton className="h-7 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
              </Card>
            ))}
          </div>
        ) : articlesError ? (
          <Card className="border-dashed border-destructive/50">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium text-destructive">{t('home.articles.error') || 'Error loading articles'}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t('home.articles.errorDescription') || 'Please try again later'}
              </p>
            </CardContent>
          </Card>
        ) : articles.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-lg font-medium">{t('news.noArticles') || 'No news articles yet'}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t('news.noArticlesDescription') || 'Check back later for community news and announcements'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <TwoColumnMasonry
              entries={feedEntries}
              shouldReduceMotion={shouldReduceMotion}
              placeholderText={t('news.moreComingSoon') || "Больше новостей впереди..."}
              renderItem={(article) => (
                <ArticleCardSquare
                  article={article}
                  onTagClick={handleTagClick}
                  onArticleClick={handleArticleClick}
                  hideTags
                  hideDifficulty
                  hidePublicationType
                />
              )}
              renderAd={(entry) => (
                entry.type === 'ad' ? <AdCard key={`ad-${entry.data.id}`} ad={entry.data} context="feed" /> : null
              )}
            />

          </>
        )}
      </main>
    </div>
  )
}
