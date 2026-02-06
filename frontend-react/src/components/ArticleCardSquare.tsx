import { User, Calendar, Clock, Eye, ImageOff, XCircle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'
import { Badge } from '@/components/ui/badge'
import type { Article } from '@/types/article'
import { memo, useEffect, useRef, useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { getUserProfileMinimal } from '@/api/profile'

interface ArticleCardSquareProps {
  article: Article
  onTagClick?: (tag: string) => void
  onArticleClick?: (articleId: string) => void
  onMouseEnter?: () => void
}

export const ArticleCardSquare = memo(function ArticleCardSquare({
  article,
  onTagClick,
  onArticleClick,
  onMouseEnter,
}: ArticleCardSquareProps) {
  const { t } = useTranslation()
  const isMobile = useMediaQuery('(max-width: 770px)')
  const [authorProfile, setAuthorProfile] = useState<{ username?: string; nickname?: string } | null>(null)
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const lastPreviewUrlRef = useRef<string | undefined>(article.previewImage)

  useEffect(() => {
    if (lastPreviewUrlRef.current !== article.previewImage) {
      lastPreviewUrlRef.current = article.previewImage
      setPreviewLoaded(false)
      setPreviewError(false)
    }
  }, [article.previewImage])

  useEffect(() => {
    if (article.author?.id) {
      getUserProfileMinimal(article.author.id).then(setAuthorProfile)
    }
  }, [article.author?.id])

  const authorName =
    article.author?.username?.trim() ||
    authorProfile?.username?.trim() ||
    authorProfile?.nickname?.trim() ||
    article.author?.nickname?.trim() ||
    (article as any).author_username ||
    (article as any).username ||
    ''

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

  return (
    <Card
      className="group overflow-hidden border border-border/60 bg-surface-subtle transition-all duration-300 cursor-pointer h-full flex flex-col hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
      onClick={() => onArticleClick?.(article.id)}
      onMouseEnter={onMouseEnter}
    >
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
      <div className="flex flex-1 flex-col min-h-0">
        {/* Body: заголовок и описание растягиваются, теги прижаты к низу */}
        <div className="px-5 pt-5 pb-0 flex flex-col flex-1 min-h-0">
          <div className="space-y-2 flex-1 min-h-0">
            <h3 className="font-semibold tracking-tight group-hover:text-primary transition-colors break-words overflow-wrap-anywhere word-break-break-word" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
              {article.title}
            </h3>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {article.excerpt || article.content.slice(0, 100) + '...'}
            </p>
          </div>
          {article.tags.length > 0 && (
            <div className="flex items-start gap-1.5 flex-wrap mt-auto pt-3">
              {article.tags.slice(0, 2).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="rounded-md text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary cursor-pointer transition-all duration-200 break-words overflow-wrap-anywhere hover:bg-primary/20 hover:scale-110 hover:ring-2 hover:ring-primary/30"
                  style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    onTagClick?.(tag)
                  }}
                >
                  {tag}
                </Badge>
              ))}
              {article.tags.length > 2 && (
                <Badge variant="secondary" className="rounded-md text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border border-transparent">
                  +{article.tags.length - 2}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Footer: слева автор • просмотры • время чтения; справа дата отдельно */}
        <footer className="mt-2 px-5 py-3 border-t border-border/50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap min-w-0">
            {authorName && (
              <>
                <User className="h-3 w-3 shrink-0" />
                {(isMobile && authorName.length > 10) || (!isMobile && authorName.length > 20) ? (
                  <div className="w-[4.5rem] sm:w-[5.5rem] shrink-0 overflow-hidden" title={authorName}>
                    <div className="inline-flex w-max animate-marquee-author">
                      <span className="font-medium whitespace-nowrap pr-3">{authorName}</span>
                      <span className="font-medium whitespace-nowrap pr-3">{authorName}</span>
                    </div>
                  </div>
                ) : (
                  <span className="font-medium truncate max-w-[100px] sm:max-w-[120px]" title={authorName}>{authorName}</span>
                )}
                <span className="text-border shrink-0">•</span>
              </>
            )}
            <div className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span className="font-medium">{article.views ?? (article as any).views_count ?? (article as any).view_count ?? (article as any).viewsCount ?? (article as any).stats?.views ?? 0}</span>
            </div>
            <span className="text-border shrink-0">•</span>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3 shrink-0" />
              <span>{formatReadMinutes(getReadMinutes())} {t('article.readTime')}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground shrink-0">
            <Calendar className="h-3 w-3 shrink-0" />
            <span>{formatRelativeTime(article.createdAt)}</span>
          </div>
        </footer>
      </div>
    </Card>
  )
})
