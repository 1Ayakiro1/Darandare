/**
 * Компонент для отображения блогов пользователя с новым оптимизированным API
 */

import { useProfileBlogs, useUserBlogsStats } from '@/hooks/useUserProfile'
import { BlogCard } from '@/components/community/BlogCard'
import { Spinner, SquaresFour } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

interface UserProfileBlogsProps {
  userId: string
  realmId?: string | null
  className?: string
}

export function UserProfileBlogs({ 
  userId, 
  realmId, 
  className 
}: UserProfileBlogsProps) {
  const { t } = useTranslation()
  
  const {
    data: blogs,
    isLoading,
    error
  } = useProfileBlogs(userId, realmId, 50, 0)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner className="h-6 w-6 animate-spin" />
        <span className="ml-2 text-muted-foreground">
          {t('profile.loadingBlogs') || 'Загрузка блогов...'}
        </span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <SquaresFour className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">
          {t('profile.errorLoadingBlogs') || 'Ошибка загрузки блогов'}
        </h3>
        <p className="text-muted-foreground text-sm">
          {t('profile.tryAgainLater') || 'Попробуйте обновить страницу позже'}
        </p>
      </div>
    )
  }

  if (!blogs || blogs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <SquaresFour className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">
          {t('profile.noBlogs') || 'Нет блогов'}
        </h3>
        <p className="text-muted-foreground text-sm">
          {t('profile.userHasNoBlogs') || 'Этот пользователь еще не создал ни одного блога'}
        </p>
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        {blogs.map((blog) => (
          <BlogCard
            key={blog.id}
            blog={{
              id: blog.id,
              name: blog.name,
              description: blog.description || '',
              owner_id: blog.owner_id,
              owner_username: blog.owner_username || '',
              owner_avatar_url: blog.owner_avatar_url,
              owner_tag: blog.owner_tag,
              created_at: blog.created_at,
              updated_at: blog.updated_at,
              views: blog.views || 0,
              subscribers_count: blog.subscribers_count || 0,
              realm_id: blog.realm_id,
              is_private: blog.is_private || false,
              allow_comments: blog.allow_comments !== false,
              allow_subscriptions: blog.allow_subscriptions !== false,
            }}
            realmSlugOverride={realmId ? undefined : undefined}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * Компонент для отображения статистики блогов пользователя
 */
export function UserProfileBlogsStats({ 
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
  } = useUserBlogsStats(userId, realmId, false)

  if (isLoading || error || !stats) {
    return null
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
      <div className="text-center">
        <div className="text-2xl font-bold text-foreground">
          {stats.public_blogs}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('profile.publicBlogs') || 'Публичные блоги'}
        </div>
      </div>
      
      <div className="text-center">
        <div className="text-2xl font-bold text-foreground">
          {stats.total_subscribers}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('profile.totalSubscribers') || 'Подписчиков'}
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
          {stats.total_blogs}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('profile.totalBlogs') || 'Всего блогов'}
        </div>
      </div>
    </div>
  )
}
