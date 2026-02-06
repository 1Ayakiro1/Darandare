import { User, Calendar, Clock, Eye, ImageOff, XCircle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'
import { Badge } from '@/components/ui/badge'
import type { Article } from '@/types/article'
import { memo, useMemo, useEffect, useRef, useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { getUserProfileMinimal } from '@/api/profile'

interface ArticleCardLineProps {
  article: Article
  onTagClick?: (tag: string) => void
  onArticleClick?: (articleId: string) => void
  onMouseEnter?: () => void
}

export const ArticleCardLine = memo(function ArticleCardLine({
  article,
  onTagClick,
  onArticleClick,
  onMouseEnter,
}: ArticleCardLineProps) {
  const { t } = useTranslation()
  const isMobile = useMediaQuery('(max-width: 770px)')
  const [authorProfile, setAuthorProfile] = useState<any>(null)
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

  const authorName = useMemo(
    () =>
      article.author?.username?.trim() ||
      authorProfile?.username?.trim() ||
      authorProfile?.nickname?.trim() ||
      article.author?.nickname?.trim() ||
      (article as any).author_username ||
      (article as any).username ||
      '',
    [authorProfile, article.author?.username, article.author?.nickname]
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

  const getReadMinutes = () => {
    const raw =
      article.readTimeMinutes ??
      (article as any).read_time_minutes ??
      (article as any).read_time ??
      (article as any).readTime ??
      (article as any).read_minutes ??
      undefined
    const num = Number(raw)
    return Number.isFinite(num) && num > 0 ? Math.max(1, Math.round(num * 2) / 2) : 1
  }
  const formatReadMinutes = (m: number) => (Number.isInteger(m) ? m : m.toFixed(1))

  const viewsCount =
    article.views ??
    (article as any).views_count ??
    (article as any).view_count ??
    (article as any).viewsCount ??
    (article as any).stats?.views ??
    0

  const metaLine = (
    <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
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
            <span className="font-medium truncate max-w-[90px] sm:max-w-none" title={authorName}>{authorName}</span>
          )}
          <span className="text-border shrink-0">•</span>
        </>
      )}
      <div className="flex items-center gap-1">
        <Calendar className="h-3 w-3 shrink-0" />
        <span>{formatRelativeTime(article.createdAt)}</span>
      </div>
      <span className="text-border shrink-0">•</span>
      <div className="flex items-center gap-1">
        <Clock className="h-3 w-3 shrink-0" />
        <span>{formatReadMinutes(getReadMinutes())} {t('article.readTime')}</span>
      </div>
      <span className="text-border shrink-0">•</span>
      <div className="flex items-center gap-1">
        <Eye className="h-3.5 w-3.5 shrink-0" />
        <span className="font-medium">{viewsCount}</span>
      </div>
    </div>
  )

  const imageBlock = (
    <div className="relative w-full sm:w-28 sm:shrink-0 overflow-hidden rounded-t-lg sm:rounded-l-lg sm:rounded-tr-none bg-surface-subtle border-b sm:border-b-0 sm:border-r border-border/50 flex items-center justify-center">
      <div className="relative aspect-video sm:aspect-[4/3] sm:h-full sm:min-h-[88px] w-full flex items-center justify-center overflow-hidden">
        {article.previewImage && (
          <>
            <div className="absolute inset-0 overflow-hidden">
              <img
                src={article.previewImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-md scale-[2.5] brightness-110 saturate-[1.5] contrast-105"
              />
            </div>
            <img
              src={article.previewImage}
              alt=""
              className={`relative h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105 ${previewLoaded && !previewError ? 'opacity-100' : 'opacity-0'}`}
              loading="lazy"
              onLoad={() => setPreviewLoaded(true)}
              onError={() => setPreviewError(true)}
            />
          </>
        )}
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-muted/80 text-muted-foreground ${!article.previewImage || !previewLoaded || previewError ? 'flex' : 'hidden'}`}
        >
          {!article.previewImage && (
            <>
              <ImageOff className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 opacity-60" aria-hidden />
              <span className="text-[10px]">{t('article.noPreview')}</span>
            </>
          )}
          {article.previewImage && !previewLoaded && !previewError && (
            <div className="absolute inset-0 preview-loading-track bg-muted/80" aria-hidden>
              <div className="preview-loading-dot preview-loading-dot-sm" />
            </div>
          )}
          {article.previewImage && previewError && (
            <>
              <XCircle className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 opacity-60" aria-hidden />
              <span className="text-[10px]">{t('article.previewLoadError')}</span>
            </>
          )}
        </div>
      </div>
      {article.previewImage && previewLoaded && !previewError && <ArticlePreviewZoom src={article.previewImage} alt={article.title} />}
    </div>
  )

  const contentBlock = (
    <div className="flex-1 min-w-0 p-3 sm:p-4 flex flex-col gap-1.5 sm:gap-2">
      <h3 className="font-semibold text-sm sm:text-base tracking-tight group-hover:text-primary transition-colors line-clamp-2 break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
        {article.title}
      </h3>
      {metaLine}
      <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-snug">
        {article.excerpt || article.content.slice(0, 120) + '…'}
      </p>
      {article.tags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
          {article.tags.slice(0, 3).map((tag) => (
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
          {article.tags.length > 3 && (
            <Badge variant="secondary" className="rounded-md text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border border-transparent">
              +{article.tags.length - 3}
            </Badge>
          )}
        </div>
      )}
    </div>
  )

  return (
    <Card
      className="group overflow-hidden border border-border/60 bg-surface-subtle transition-all duration-300 cursor-pointer hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
      onClick={() => onArticleClick?.(article.id)}
      onMouseEnter={onMouseEnter}
    >
      {/* Mobile: колонка (картинка сверху, контент снизу) */}
      <div className="flex flex-col sm:hidden">
        {imageBlock}
        {contentBlock}
      </div>
      {/* Desktop: строка (картинка слева, контент справа) */}
      <div className="hidden sm:flex sm:items-stretch">
        {imageBlock}
        {contentBlock}
      </div>
    </Card>
  )
})
