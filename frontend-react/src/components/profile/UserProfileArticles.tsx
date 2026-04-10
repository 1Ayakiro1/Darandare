/**
 * Компонент для отображения статей пользователя с новым оптимизированным API
 */

import { useProfileArticles, useUserArticlesStats } from '@/hooks/useUserArticles'
import { ArticleCard } from '@/components/ArticleCard'
import { Spinner, FileText } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

interface UserProfileArticlesProps {
  userId: string
  realmId?: string | null
  className?: string
}

export function UserProfileArticles({ 
  userId, 
  realmId, 
  className 
}: UserProfileArticlesProps) {
  const { t } = useTranslation()
  
  const {
    data: articles,
    isLoading,
    error
  } = useProfileArticles(userId, realmId, 20)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner className="h-6 w-6 animate-spin" />
        <span className="ml-2 text-muted-foreground">
          {t('profile.loadingArticles') || 'Загрузка статей...'}
        </span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">
          {t('profile.errorLoadingArticles') || 'Ошибка загрузки статей'}
        </h3>
        <p className="text-muted-foreground text-sm">
          {t('profile.tryAgainLater') || 'Попробуйте обновить страницу позже'}
        </p>
      </div>
    )
  }

  if (!articles || articles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">
          {t('profile.noArticles') || 'Нет опубликованных статей'}
        </h3>
        <p className="text-muted-foreground text-sm">
          {t('profile.userHasNoArticles') || 'Этот пользователь еще не опубликовал ни одной статьи'}
        </p>
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        {articles.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            realmSlugOverride={realmId ? undefined : undefined}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * Компонент для отображения статистики статей пользователя
 */
export function UserProfileArticlesStats({ 
  userId, 
  realmId 
}: { 
  userId: string
  realmId?: string | null 
}) {
  const { t } = useTranslation()
  
  const {
    data: stats,
    isLoading,
    error
  } = useUserArticlesStats(userId, realmId, false)

  if (isLoading || error || !stats) {
    return null
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
      <div className="text-center">
        <div className="text-2xl font-bold text-foreground">
          {stats.published_articles}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('profile.publishedArticles') || 'Опубликовано'}
        </div>
      </div>
      
      <div className="text-center">
        <div className="text-2xl font-bold text-foreground">
          {stats.total_views}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('profile.totalViews') || 'Просмотров'}
        </div>
      </div>
      
      <div className="text-center">
        <div className="text-2xl font-bold text-foreground">
          {stats.total_likes}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('profile.totalLikes') || 'Лайков'}
        </div>
      </div>
      
      <div className="text-center">
        <div className="text-2xl font-bold text-foreground">
          {stats.total_comments}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('profile.totalComments') || 'Комментариев'}
        </div>
      </div>
    </div>
  )
}
