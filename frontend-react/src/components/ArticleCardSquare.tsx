import { Link } from 'react-router'
import { Calendar, Clock, Eye, ImageOff, XCircle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'
import { HubCardPopover } from '@/components/community/HubCardPopover'
import { Badge } from '@/components/ui/badge'
import type { Article } from '@/types/article'
import { memo, useEffect, useRef, useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { stripHtml } from '@/lib/utils'
import { normalizeR2Url } from '@/lib/r2-url-helper'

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
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const previewSrc = normalizeR2Url(article.previewImage) ?? undefined
  const lastPreviewUrlRef = useRef<string | undefined>(article.previewImage)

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
      className="group overflow-hidden border border-border/60 bg-surface-subtle transition-all duration-150 cursor-pointer h-full flex flex-col hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 active:scale-[0.98] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
      tabIndex={0}
      role="article"
      aria-label={article.title}
      onClick={() => onArticleClick?.(article.id)}
      onMouseEnter={onMouseEnter}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onArticleClick?.(article.id)
        }
      }}
    >
      {/* Header: avatar, author name, hubs under name (like reference) */}
      <header className="flex items-start gap-2 px-3 pt-3 pb-1" onClick={(e) => e.stopPropagation()}>
        <Link
          to={article.author?.uuid ? `/profile/${article.author.uuid}` : '#'}
          className="shrink-0 rounded-full ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          onClick={(e) => e.stopPropagation()}
        >
          <Avatar className="h-8 w-8 rounded-full border border-border/60">
            {article.author?.avatar ? (
              <AvatarImage src={article.author.avatar} alt="" className="rounded-full" />
            ) : null}
            <AvatarFallback className="rounded-full text-xs font-medium text-muted-foreground">
              {authorName.slice(0, 2).toUpperCase() || '?'}
            </AvatarFallback>
          </Avatar>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground text-sm truncate">{authorName}</p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground flex-wrap">
            {article.hubs && article.hubs.length > 0 ? (
              <>
                {article.hubs.map((hub, i) => (
                  <span key={hub.id} className="inline-flex items-center gap-0.5">
                    {i > 0 && <span className="text-muted-foreground/70">·</span>}
                    <HubCardPopover hub={hub}>
                      <Link
                        to={`/community/hubs/${hub.slug}`}
                        className="hover:text-foreground transition-colors truncate max-w-[80px] sm:max-w-[100px]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {hub.name}
                      </Link>
                    </HubCardPopover>
                  </span>
                ))}
                <span className="text-muted-foreground/70">·</span>
              </>
            ) : null}
            <span>{formatRelativeTime(article.createdAt)}</span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col min-h-0">
        <div className="px-3 pb-0 flex flex-col flex-1 min-h-0">
          <div className="space-y-1.5 flex-1 min-h-0">
            <h3 className="font-semibold tracking-tight line-clamp-2 group-hover:text-primary transition-colors break-words overflow-wrap-anywhere word-break-break-word text-sm" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
              {article.title}
            </h3>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {article.excerpt ?? stripHtml(String(article.content || ''))}
            </p>
          </div>
          {previewSrc && (
            <div className="mt-2 relative w-full overflow-hidden rounded-md border border-border/50 bg-surface-subtle">
              <div className="relative aspect-video w-full overflow-hidden">
                <img
                  src={previewSrc}
                  alt=""
                  className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${previewLoaded && !previewError ? 'opacity-100' : 'opacity-0'}`}
                  loading="lazy"
                  onLoad={() => setPreviewLoaded(true)}
                  onError={() => setPreviewError(true)}
                />
                <div className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-muted/80 text-muted-foreground ${!previewLoaded || previewError ? 'flex' : 'hidden'}`}>
                  {!previewLoaded && !previewError && (
                    <div className="absolute inset-0 preview-loading-track bg-muted/80" aria-hidden>
                      <div className="preview-loading-dot" />
                    </div>
                  )}
                  {previewError && (
                    <>
                      <XCircle className="h-8 w-8 shrink-0 opacity-60" aria-hidden />
                      <span className="text-[10px]">{t('article.previewLoadError')}</span>
                    </>
                  )}
                </div>
              </div>
              {previewLoaded && !previewError && (
                <ArticlePreviewZoom src={previewSrc} alt={article.title} />
              )}
            </div>
          )}
          {!previewSrc && (
            <div className="mt-2 relative aspect-video w-full overflow-hidden rounded-md border border-border/50 bg-muted/80 flex flex-col items-center justify-center gap-1 text-muted-foreground">
              <ImageOff className="h-8 w-8 shrink-0 opacity-60" aria-hidden />
              <span className="text-[10px]">{t('article.noPreview')}</span>
            </div>
          )}
          {article.tags.length > 0 && (
            <div className="flex items-start gap-1.5 flex-wrap mt-auto pt-3">
              {article.tags.slice(0, 2).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="inline-flex items-center rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border border-transparent cursor-pointer transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  onClick={(e) => {
                    e.stopPropagation()
                    onTagClick?.(tag)
                  }}
                  aria-label={t('article.filterByTag', { tag }) || `Tag: ${tag}`}
                >
                  {tag}
                </Badge>
              ))}
              {article.tags.length > 2 && (
                <Badge variant="secondary" className="rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border border-transparent">
                  +{article.tags.length - 2}
                </Badge>
              )}
            </div>
          )}
        </div>

        <footer className="mt-2 px-3 py-2 border-t border-border/50 flex items-center justify-between gap-2 shrink-0 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <div className="flex items-center gap-1">
              <Eye className="h-3 w-3 shrink-0" />
              <span>{article.views ?? (article as any).views_count ?? (article as any).view_count ?? (article as any).viewsCount ?? (article as any).stats?.views ?? 0}</span>
            </div>
            <span className="text-border shrink-0">·</span>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3 shrink-0" />
              <span>{formatReadMinutes(getReadMinutes())} {t('article.readTime')}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Calendar className="h-3 w-3 shrink-0" />
            <span>{formatRelativeTime(article.createdAt)}</span>
          </div>
        </footer>
      </div>
    </Card>
  )
})
