import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Calendar, Clock, Eye, ImageOff, XCircle, Bell, MoreHorizontal } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'
import { HubCardPopover } from '@/components/community/HubCardPopover'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ReactionBar } from '@/components/ReactionBar'
import type { Article } from '@/types/article'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { reactToArticle } from '@/api/articles'
import { stripHtml } from '@/lib/utils'
import { normalizeR2Url } from '@/lib/r2-url-helper'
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
  const previewSrc = normalizeR2Url(article.previewImage) ?? undefined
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

  const firstUnsubscribedHub = article.hubs?.find((h) => !subscribedHubIds.includes(h.id))

  return (
    <Card
      className="group relative overflow-hidden border border-border/60 bg-surface-subtle transition-all duration-150 cursor-pointer hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 active:scale-[0.98] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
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
      {/* Header: avatar, author name, hubs under name, subscribe + menu */}
      <header className="flex items-start justify-between gap-3 px-4 pt-4 pb-2" onClick={(e) => e.stopPropagation()}>
        <div className="flex min-w-0 flex-1 gap-3">
          <Link
            to={article.author?.uuid ? `/profile/${article.author.uuid}` : '#'}
            className="shrink-0 rounded-full ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            onClick={(e) => e.stopPropagation()}
          >
            <Avatar className="h-10 w-10 rounded-full border border-border/60">
              {article.author?.avatar ? (
                <AvatarImage src={article.author.avatar} alt="" className="rounded-full" />
              ) : null}
              <AvatarFallback className="rounded-full text-sm font-medium text-muted-foreground">
                {authorName.slice(0, 2).toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground truncate">{authorName}</p>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground flex-wrap">
              {article.hubs && article.hubs.length > 0 ? (
                <>
                  {article.hubs.map((hub, i) => (
                    <span key={hub.id} className="inline-flex items-center gap-1">
                      {i > 0 && <span className="text-muted-foreground/70">·</span>}
                      <HubCardPopover hub={hub}>
                        <Link
                          to={`/community/hubs/${hub.slug}`}
                          className="hover:text-foreground transition-colors"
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
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {firstUnsubscribedHub && onSubscribeToHub && (
            <Button
              variant="outline"
              size="sm"
              className="min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-3 text-xs gap-1.5"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSubscribeToHub(firstUnsubscribedHub)
              }}
              aria-label={t('feedSettings.subscribeTo', { name: firstUnsubscribedHub.name })}
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('feedSettings.subscribe')}</span>
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 min-w-[44px] min-h-[44px] rounded-full"
                aria-label={t('common.moreOptions') || 'More options'}
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={() => onArticleClick?.(article.id)}>
                {t('article.open') ?? 'Open article'}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  navigator.clipboard?.writeText(window.location.origin + `/article/${article.id}`)
                }}
              >
                {t('article.copyLink') ?? 'Copy link'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex flex-col flex-1 min-h-0">
        <div className="px-4 pb-0 space-y-3">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight line-clamp-2 group-hover:text-primary transition-colors break-words overflow-wrap-anywhere word-break-break-word px-0" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
            {article.title}
          </h2>

          {(article.excerpt || article.content) && (
            <p className="text-muted-foreground leading-relaxed line-clamp-3">
              {article.excerpt ?? stripHtml(String(article.content || ''))}
            </p>
          )}

          {!hidePreview && previewSrc && (
            <div className="relative w-full overflow-hidden rounded-md border border-border/50 bg-surface-subtle">
              <div className="relative aspect-video w-full overflow-hidden">
                <img
                  src={previewSrc}
                  alt=""
                  className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${previewLoaded && !previewError ? 'opacity-100' : 'opacity-0'}`}
                  loading="lazy"
                  onLoad={() => setPreviewLoaded(true)}
                  onError={() => setPreviewError(true)}
                />
                <div
                  className={`absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/80 text-muted-foreground ${!previewLoaded || previewError ? 'flex' : 'hidden'}`}
                >
                  {!previewLoaded && !previewError && (
                    <div className="absolute inset-0 preview-loading-track bg-muted/80" aria-hidden>
                      <div className="preview-loading-dot" />
                    </div>
                  )}
                  {previewError && (
                    <>
                      <XCircle className="h-10 w-10 shrink-0 opacity-60" aria-hidden />
                      <span className="text-xs">{t('article.previewLoadError')}</span>
                    </>
                  )}
                </div>
              </div>
              {previewLoaded && !previewError && (
                <ArticlePreviewZoom src={previewSrc} alt={article.title} />
              )}
            </div>
          )}
          {!hidePreview && !previewSrc && (
            <div className="relative aspect-video w-full overflow-hidden rounded-md border border-border/50 bg-muted/80 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <ImageOff className="h-10 w-10 shrink-0 opacity-60" aria-hidden />
              <span className="text-xs">{t('article.noPreview')}</span>
            </div>
          )}

          {article.tags.length > 0 && (
            <div className="flex items-start gap-2 flex-wrap">
              {article.tags.slice(0, 4).map((tag) => (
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
              {article.tags.length > 4 && (
                <Badge variant="secondary" className="rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border border-transparent">
                  +{article.tags.length - 4}
                </Badge>
              )}
            </div>
          )}
        </div>

        <footer className="mt-2 px-4 py-4 border-t border-border/50 flex flex-col gap-3 shrink-0">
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
