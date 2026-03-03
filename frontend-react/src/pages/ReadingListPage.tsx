import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookmarkSimple, Clock, Trash, DotsThreeOutlineVertical, Calendar, ShareNetwork, ArrowSquareOut } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { getBookmarks, removeBookmark } from '@/api/bookmarks'
import { toast } from 'sonner'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { logger } from '@/lib/logger'
import { ArticleCardTags } from '@/components/article-card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export default function ReadingListPage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const handleRateLimitError = useRateLimitHandler()

  // Fetch bookmarks from backend
  const { data: bookmarks = [], isLoading } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: () => getBookmarks(0, 100),
    enabled: !!user, // Запрашиваем только если пользователь авторизован
    staleTime: 2 * 60 * 1000, // 2 минуты
    gcTime: 30 * 60 * 1000, // 30 минут
  })

  // Remove bookmark mutation
  const removeBookmarkMutation = useMutation({
    mutationFn: removeBookmark,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      toast.success(t('bookmarks.remove'), {
        description: t('bookmarks.removedFromBookmarks'),
      })
    },
    onError: (error) => {
      if (handleRateLimitError(error)) {
        return
      }
      logger.error('Failed to remove bookmark:', error)
      toast.error(t('bookmarks.removeError'))
    },
  })

  const sortedItems = useMemo(
    () =>
      [...bookmarks].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [bookmarks]
  )

  const formatRelativeTime = (date: string) => {
    const now = new Date()
    const past = new Date(date)
    const diffInMs = now.getTime() - past.getTime()
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))
    const diffInMonths = Math.floor(diffInDays / 30)
    const diffInYears = Math.floor(diffInDays / 365)

    if (diffInMinutes < 1) return t('time.justNow')
    if (diffInMinutes < 60) return t('time.minutesAgo', { count: diffInMinutes })
    if (diffInHours < 24) return t('time.hoursAgo', { count: diffInHours })
    if (diffInDays < 30) return t('time.daysAgo', { count: diffInDays })
    if (diffInMonths < 12) return t('time.monthsAgo', { count: diffInMonths })
    return t('time.yearsAgo', { count: diffInYears })
  }

  const handleOpenArticle = (articleId: string) => {
    navigate(`${communityBase}/articles/${articleId}`)
  }

  const handleRemove = async (articleId: string) => {
    removeBookmarkMutation.mutate(articleId)
  }

  const handleShare = async (articleId: string, title: string) => {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}/article/${articleId}`
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        toast.success(t('article.shared'), {
          description: t('article.sharedDescription'),
        })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url)
        toast.success(t('article.copied'), {
          description: t('article.shareLink'),
        })
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
        return
      }
      logger.error('Failed to share article from bookmarks:', err)
      toast.error(t('article.shareFailed'), {
        description: t('article.shareFailedDescription'),
      })
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen app-surface">
        <main id="main" className="container flex flex-col items-center justify-center py-12 sm:py-16 text-center px-4 sm:px-6">
          <Card className="max-w-md w-full border-dashed bg-muted/20">
            <CardContent className="flex flex-col items-center gap-3 sm:gap-4 py-8 sm:py-10 px-4 sm:px-6">
              <BookmarkSimple className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground" />
              <CardTitle className="text-base sm:text-xl">{t('bookmarks.signInRequired')}</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {t('bookmarks.signInDescription')}
              </CardDescription>
              <Button onClick={() => navigate('/auth')} className="h-9 sm:h-10 text-xs sm:text-sm">{t('auth.signIn')}</Button>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen app-surface">
        <main id="main" className="container py-6 sm:py-8 px-4 sm:px-6">
          <Card>
            <CardContent className="flex items-center justify-center py-12 sm:py-16 px-4 sm:px-6">
              <p className="text-sm sm:text-base text-muted-foreground">{t('common.loading')}</p>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen app-surface">
      <main id="main" className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
        {sortedItems.length === 0 ? (
          <Card className="mx-auto max-w-2xl w-full border-dashed bg-muted/30">
            <CardContent className="flex flex-col items-center justify-center gap-3 sm:gap-4 py-10 sm:py-12 text-center px-4 sm:px-6">
              <BookmarkSimple className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />
              <CardTitle className="text-base sm:text-xl">{t('bookmarks.noSavedArticles')}</CardTitle>
              <CardDescription className="max-w-md text-xs sm:text-sm">
                {t('bookmarks.noSavedArticlesDescription')}
              </CardDescription>
              <Button onClick={() => navigate(communityBase)} className="h-9 sm:h-10 text-xs sm:text-sm">{t('bookmarks.browseArticles')}</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mx-auto w-full max-w-[var(--feed-max-width)] space-y-3 sm:space-y-4 lg:space-y-5">
            {sortedItems.map((bookmark) => {
              const article = bookmark.article
              // Обрабатываем content: может быть строкой (HTML) или объектом (ProseMirror JSON)
              let plainText = ''
              if (typeof article.content === 'string') {
                plainText = article.content.replace(/<[^>]*>/g, '')
              } else if (article.content && typeof article.content === 'object') {
                // Если это ProseMirror JSON, пытаемся извлечь текст
                try {
                  const extractText = (node: any): string => {
                    if (typeof node === 'string') return node
                    if (node?.text) return node.text
                    if (node?.content && Array.isArray(node.content)) {
                      return node.content.map(extractText).join(' ')
                    }
                    return ''
                  }
                  plainText = extractText(article.content)
                } catch {
                  plainText = ''
                }
              }
              const readTime = Math.ceil(plainText.length / 1000) || 1

              return (
                <div key={bookmark.id} className="flex w-full items-stretch gap-2">
                  <Card
                    className="group relative flex-1 min-w-0 overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-all duration-150 cursor-pointer hover:bg-surface-hover/50 active:scale-[0.99] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
                    style={{ borderRadius: 'var(--radius-md)' }}
                    onClick={() => handleOpenArticle(article.id)}
                    tabIndex={0}
                    role="article"
                    aria-label={article.title}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleOpenArticle(article.id)
                      }
                    }}
                  >
                    <div className="flex flex-col flex-1 min-h-0">
                      <div className="px-[var(--card-padding-inline)] py-[var(--card-padding-block)] space-y-[var(--card-section-gap)] relative">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight line-clamp-2 group-hover:text-primary transition-colors break-words overflow-wrap-anywhere word-break-break-word pr-8" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                            {article.title}
                          </h2>
                          <div className="absolute top-2 right-2">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 min-w-[32px] min-h-[32px] rounded-md text-muted-foreground hover:text-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                  aria-label={t('bookmarks.actions') || t('common.moreOptions') || 'More options'}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <DotsThreeOutlineVertical className="h-4 w-4" weight="fill" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                <DropdownMenuItem
                                  onSelect={(e) => {
                                    e.preventDefault()
                                    handleShare(article.id, article.title)
                                  }}
                                >
                                  <ShareNetwork className="h-4 w-4 mr-2" />
                                  {t('common.share')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={(e) => {
                                    e.preventDefault()
                                    handleOpenArticle(article.id)
                                  }}
                                >
                                  <ArrowSquareOut className="h-4 w-4 mr-2" />
                                  {t('article.open') ?? t('post.openPost')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                  onSelect={(e) => {
                                    e.preventDefault()
                                    handleRemove(article.id)
                                  }}
                                  disabled={removeBookmarkMutation.isPending}
                                >
                                  <Trash className="h-4 w-4 mr-2" />
                                  {t('bookmarks.remove')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        {(article.excerpt || plainText) && (
                          <p className="text-muted-foreground leading-relaxed line-clamp-3">
                            {article.excerpt || (plainText.length > 160 ? plainText.slice(0, 160) + '…' : plainText)}
                          </p>
                        )}

                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
                          <span className="shrink-0 flex items-center gap-1">
                            <Calendar className="h-3 w-3 shrink-0" />
                            <span>{formatRelativeTime(bookmark.createdAt)}</span>
                          </span>
                          <span className="shrink-0">·</span>
                          <span className="flex items-center gap-1 shrink-0">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>{readTime} мин</span>
                          </span>
                        </div>

                        <ArticleCardTags
                          tags={article.tags || []}
                          maxVisible={4}
                          ariaLabelForTag={(tag) => t('article.filterByTag', { tag }) || `Tag: ${tag}`}
                        />
                      </div>
                    </div>
                  </Card>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}


