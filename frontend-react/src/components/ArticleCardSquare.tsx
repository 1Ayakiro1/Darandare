import { Link } from 'react-router'
import { Clock, Eye } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ArticleCardPreview, ArticleCardTags, ArticleCardMeta } from '@/components/article-card'
import type { Article } from '@/types/article'
import { memo, useEffect, useRef, useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { useRealmSlugOrDefault } from '@/hooks/useRealm'
import { getProfilePath } from '@/lib/realms'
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
  const realmSlug = useRealmSlugOrDefault()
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
      className="group overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-all duration-150 cursor-pointer h-full flex flex-col hover:bg-surface-hover/50 active:scale-[0.99] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
      style={{ borderRadius: 'var(--radius-md)' }}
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
      {/* Header: avatar + author + meta (one compact block) */}
      <header className="flex items-center gap-2.5 p-4 pb-2" onClick={(e) => e.stopPropagation()}>
        <Link
          to={article.author?.uuid ? getProfilePath(realmSlug, article.author.uuid) : '#'}
          className="shrink-0 rounded-[var(--radius-md)] ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          onClick={(e) => e.stopPropagation()}
        >
          <Avatar className="h-9 w-9 rounded-[var(--radius-md)] border border-border/60">
            {article.author?.avatar ? (
              <AvatarImage src={article.author.avatar} alt="" className="rounded-[var(--radius-md)]" />
            ) : null}
            <AvatarFallback className="rounded-[var(--radius-md)] text-xs font-medium text-muted-foreground">
              {authorName.slice(0, 2).toUpperCase() || '?'}
            </AvatarFallback>
          </Avatar>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground text-sm truncate">{authorName}</p>
          <ArticleCardMeta
            hubs={article.hubs}
            createdAt={article.createdAt}
            formatRelativeTime={formatRelativeTime}
            compact
          />
        </div>
      </header>

      {/* Body: title, excerpt, preview, tags */}
      <div className="flex flex-1 flex-col min-h-0 px-4 pb-0">
        <h3 className="text-base font-semibold leading-tight tracking-tight line-clamp-2 group-hover:text-primary transition-colors break-words overflow-wrap-anywhere mb-1.5" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
          {article.title}
        </h3>
        <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
          {article.excerpt ?? stripHtml(String(article.content || ''))}
        </p>
        <ArticleCardPreview
          src={previewSrc}
          alt=""
          title={article.title}
          loaded={previewLoaded}
          error={previewError}
          onLoad={() => setPreviewLoaded(true)}
          onError={() => setPreviewError(true)}
          compact
          loadErrorLabel={t('article.previewLoadError')}
          noPreviewLabel={t('article.noPreview')}
          className="mb-3"
        />
        <ArticleCardTags
          tags={article.tags}
          maxVisible={2}
          onTagClick={onTagClick}
          ariaLabelForTag={(tag) => t('article.filterByTag', { tag }) || `Tag: ${tag}`}
          className="mt-auto"
        />
      </div>

      {/* Footer: views + read time only (time already in header meta) */}
      <footer className="px-4 py-3 mt-auto border-t border-border/50 flex items-center gap-2 shrink-0 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Eye className="h-3.5 w-3.5 shrink-0" />
          {article.views ?? (article as any).views_count ?? (article as any).view_count ?? (article as any).viewsCount ?? (article as any).stats?.views ?? 0}
        </span>
        <span className="text-border">·</span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          {formatReadMinutes(getReadMinutes())} {t('article.readTime')}
        </span>
      </footer>
    </Card>
  )
})
