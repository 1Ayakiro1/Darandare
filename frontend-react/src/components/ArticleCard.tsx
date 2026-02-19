import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Calendar, Clock, User, Eye, ImageOff, XCircle, Bell } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ReactionBar } from '@/components/ReactionBar'
import type { Article } from '@/types/article'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { reactToArticle } from '@/api/articles'
import { stripHtml } from '@/lib/utils'
import { memo, useEffect, useRef, useState } from 'react'

interface ArticleCardProps {
  article: Article
  onTagClick?: (tag: string) => void
  onArticleClick?: (articleId: string) => void
  onMouseEnter?: () => void
  hidePreview?: boolean
  /** Subscribed hub IDs (to show Subscribe only for unsubscribed hubs) */
  subscribedHubIds?: string[]
  /** Called when user clicks Subscribe to hub; use to toggle subscription and show toast */
  onSubscribeToHub?: (hub: { id: string; name: string; slug: string }) => void
}

export const ArticleCard = memo(function ArticleCard({
  article,
  onTagClick,
  onArticleClick,
  onMouseEnter,
  hidePreview = false,
  subscribedHubIds = [],
  onSubscribeToHub,
}: ArticleCardProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const [isReacting, setIsReacting] = useState(false)
  const lastPreviewUrlRef = useRef<string | undefined>(article.previewImage)

  const handleReaction = async (code: string) => {
    if (!user || isReacting) return
    setIsReacting(true)
    try {
      await reactToArticle(article.id, code)
      queryClient.invalidateQueries({ queryKey: ['articles'] })
      queryClient.invalidateQueries({ queryKey: ['article', article.id] })
    } finally {
      setIsReacting(false)
    }
  }

  // Сброс только при реальной смене URL превью (не при перерендере с тем же URL)
  useEffect(() => {
    if (lastPreviewUrlRef.current !== article.previewImage) {
      lastPreviewUrlRef.current = article.previewImage
      setPreviewLoaded(false)
      setPreviewError(false)
    }
  }, [article.previewImage])

  // Author data already comes from Supabase JOIN — no extra API call needed
  const authorName =
    article.author?.username?.trim() ||
    article.author?.nickname?.trim() ||
    (article as any).author_username ||
    (article as any).username ||
    ''

  // Map old difficulty values to new ones for backward compatibility
  const getDifficultyKey = (difficulty: string | undefined): string => {
    if (!difficulty) return ''
    const difficultyMap: Record<string, string> = {
      'easy': 'beginner',
      'medium': 'intermediate',
      'hard': 'advanced',
      'beginner': 'beginner',
      'intermediate': 'intermediate',
      'advanced': 'advanced',
    }
    return difficultyMap[difficulty.toLowerCase()] || difficulty
  }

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


  const getReadMinutes = () => {
    const apiMinutesRaw =
      article.readTimeMinutes ??
      (article as any).read_time_minutes ??
      (article as any).read_time ??
      (article as any).readTime ??
      (article as any).read_minutes ??
      undefined
    const apiMinutesNum = Number(apiMinutesRaw)
    return Number.isFinite(apiMinutesNum) && apiMinutesNum > 0
      ? Math.max(1, Math.round(apiMinutesNum * 2) / 2)
      : 1 // fallback to 1 minute if API doesn't provide value
  }

  const formatReadMinutes = (minutes: number) => (Number.isInteger(minutes) ? minutes : minutes.toFixed(1))

  const viewsCount =
    article.views ??
    (article as any).views_count ??
    (article as any).view_count ??
    (article as any).viewsCount ??
    (article as any).stats?.views ??
    0

  return (
    <Card
      className="group relative overflow-hidden border border-border/60 bg-surface-subtle transition-all duration-300 cursor-pointer hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
      onClick={() => onArticleClick?.(article.id)}
      onMouseEnter={onMouseEnter}
    >
      {!hidePreview && (
        <div className="relative w-full overflow-hidden border-b border-border/50 bg-surface-subtle">
          <div className="relative aspect-video w-full overflow-hidden">
            {article.previewImage && (
              <img
                src={article.previewImage}
                alt=""
                className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${previewLoaded && !previewError ? 'opacity-100' : 'opacity-0'}`}
                loading="lazy"
                onLoad={() => setPreviewLoaded(true)}
                onError={() => setPreviewError(true)}
              />
            )}
            <div
              className={`absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/80 text-muted-foreground ${!article.previewImage || !previewLoaded || previewError ? 'flex' : 'hidden'}`}
            >
              {!article.previewImage && (
                <>
                  <ImageOff className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 opacity-60" aria-hidden />
                  <span className="text-xs">{t('article.noPreview')}</span>
                </>
              )}
              {article.previewImage && !previewLoaded && !previewError && (
                <div className="absolute inset-0 preview-loading-track bg-muted/80" aria-hidden>
                  <div className="preview-loading-dot" />
                </div>
              )}
              {article.previewImage && previewError && (
                <>
                  <XCircle className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 opacity-60" aria-hidden />
                  <span className="text-xs">{t('article.previewLoadError')}</span>
                </>
              )}
            </div>
          </div>
          {article.previewImage && previewLoaded && !previewError && (
            <ArticlePreviewZoom src={article.previewImage} alt={article.title} />
          )}
        </div>
      )}

      <div className="flex flex-col flex-1 min-h-0">
        {/* Body: same padding top/sides, no bottom — footer has its own */}
        <div className="px-6 pt-6 pb-0 space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight group-hover:text-primary transition-colors break-words overflow-wrap-anywhere word-break-break-word" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                {article.title}
              </h2>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                <span className="font-medium">{authorName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                <span>{formatRelativeTime(article.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {formatReadMinutes(getReadMinutes())} {t('article.readTime')}
                </span>
              </div>
            </div>
          </div>

          {(article.excerpt || article.content) && (
            <p className="text-muted-foreground leading-relaxed">
              {article.excerpt ?? stripHtml(String(article.content || ''))}
            </p>
          )}

          {article.tags.length > 0 && (
            <div className="flex items-start gap-2 flex-wrap">
              {article.tags.slice(0, 4).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary cursor-pointer transition-all duration-200 break-words overflow-wrap-anywhere hover:bg-primary/20 hover:scale-110 hover:ring-2 hover:ring-primary/30"
                  style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    onTagClick?.(tag)
                  }}
                >
                  {tag}
                </Badge>
              ))}
              {article.tags.length > 4 && (
                <Badge variant="secondary" className="rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border border-transparent">
                  +{article.tags.length - 4}
                </Badge>
              )}
            </div>
          )}

          {article.hubs && article.hubs.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
              {article.hubs.map((hub) => {
                const isSubscribed = subscribedHubIds.includes(hub.id)
                return (
                  <span key={hub.id} className="inline-flex items-center gap-1">
                    <Link
                      to={`/community/hubs/${hub.slug}`}
                      className="inline-flex items-center border px-2.5 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] border-border hover:bg-muted"
                    >
                      {hub.name}
                    </Link>
                    {onSubscribeToHub && !isSubscribed && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 min-w-[44px] px-2 text-xs gap-1"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          onSubscribeToHub(hub)
                        }}
                        aria-label={t('feedSettings.subscribeTo', { name: hub.name })}
                      >
                        <Bell className="h-3 w-3" />
                        {t('feedSettings.subscribe')}
                      </Button>
                    )}
                  </span>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer: smaller gap (mt-2) to reduce excess bottom space; py-4 keeps footer area comfortable */}
        <footer className="mt-2 px-6 py-4 border-t border-border/50 flex flex-col gap-3 shrink-0">
          <div
            className="flex items-center gap-2 flex-wrap"
            onClick={(e) => e.stopPropagation()}
            role="group"
            aria-label="Reactions"
          >
            <ReactionBar
              userReaction={article.userReaction ?? null}
              reactionCounts={article.reaction_counts}
              onReact={handleReaction}
              disabled={!user || isReacting}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Eye className="h-4 w-4" />
                <span className="font-medium">{viewsCount}</span>
              </div>
            </div>
            {article.difficulty && (
              <Badge variant="secondary" className="bg-primary/10 text-primary text-[10px] sm:text-xs px-2.5 py-0.5 font-semibold capitalize border border-transparent">
                {t(`createArticle.difficultyOptions.${getDifficultyKey(article.difficulty)}`)}
              </Badge>
            )}
          </div>
        </footer>
      </div>
    </Card>
  )
})
