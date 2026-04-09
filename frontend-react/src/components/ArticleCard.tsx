import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Clock, Eye, DotsThreeOutlineVertical } from '@phosphor-icons/react'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ArticleCardPreview, ArticleCardTags, ArticleCardMeta } from '@/components/article-card'
import { ArticleCardActions } from '@/components/article-card/ArticleCardActions'
import { UserCardPopover } from '@/components/community/UserCardPopover'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ReactionBar } from '@/components/ReactionBar'
import type { Article } from '@/types/article'
import { useTranslation } from '@/hooks/useTranslation'
import { useRealmSlugOrDefault } from '@/hooks/useRealm'
import { getProfilePath } from '@/lib/realms'
import { useAuthStore } from '@/stores/authStore'
import { toggleBookmark as toggleBookmarkApi } from '@/api/bookmarks'
import { useArticleReactionMutation } from '@/hooks/useArticleReactionMutation'
import { stripHtml } from '@/lib/utils'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { MAX_ARTICLE_HUBS } from '@/pages/create-edit/constants'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

interface ArticleCardProps {
  article: Article
  onTagClick?: (tag: string) => void
  onArticleClick?: (articleId: string) => void
  onMouseEnter?: () => void
  hidePreview?: boolean
  /** When set (e.g. on For You page), use for profile link and show realm badge */
  realmSlugOverride?: string
}

export const ArticleCard = memo(function ArticleCard({
  article,
  onTagClick,
  onArticleClick,
  onMouseEnter,
  hidePreview = false,
  realmSlugOverride,
}: ArticleCardProps) {
  const { t } = useTranslation()
  const realmSlug = realmSlugOverride ?? useRealmSlugOrDefault()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState<boolean | undefined>(article.isBookmarked)
  const rawPreview = (article as any).previewImage ?? (article as any).preview_image ?? null;
  const previewSrc = normalizeR2Url(rawPreview) ?? undefined;
  const [urlStatus, setUrlStatus] = useState<string>('checking...');
  
  // Проверяем URL
  useEffect(() => {
    if (previewSrc) {
      fetch(previewSrc, { method: 'HEAD' })
        .then(response => {
          setUrlStatus(`${response.status} ${response.statusText}`);
        })
        .catch(error => {
          setUrlStatus(`ERROR: ${error.message}`);
        });
    }
  }, [previewSrc]);
  
  // ВРЕМЕННЫЙ ТЕСТ - покажем что у нас есть
  console.log('=== ARTICLE CARD DEBUG ===');
  console.log('Article ID:', article.id);
  console.log('Raw preview:', rawPreview);
  console.log('Preview src:', previewSrc);
  console.log('Article object keys:', Object.keys(article));
  console.log('=========================');
  const lastPreviewUrlRef = useRef<string | undefined>(article.previewImage)

  
  const reactMutation = useArticleReactionMutation(article.id, { currentArticle: article })
  const handleReaction = useCallback(
    (code: string) => {
      if (!user) return
      reactMutation.mutate(
        { reaction: code },
        {
          onError: () => {
            toast.error(t('article.reactionError'))
          },
        }
      )
    },
    [user, reactMutation, t]
  )

  // Сброс только при реальной смене URL превью (не при перерендере с тем же URL)
  useEffect(() => {
    if (lastPreviewUrlRef.current !== article.previewImage) {
      lastPreviewUrlRef.current = article.previewImage
      setPreviewLoaded(false)
      setPreviewError(false)
    }
  }, [article.previewImage])

  useEffect(() => {
    setIsBookmarked(article.isBookmarked)
  }, [article.isBookmarked])

  // Author display name: используем только username, fallbacks для legacy API
  const authorName =
    article.author?.username?.trim() ||
    article.author_username?.trim() ||
    article.username?.trim() ||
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


  const getReadMinutes = (): number => {
    // Используем готовое поле из API, которое уже рассчитано
    const apiMinutes = article.readTimeMinutes;
    if (typeof apiMinutes === 'number' && apiMinutes > 0) {
      return Math.max(1, Math.round(apiMinutes * 2) / 2);
    }

    // Fallback для старых полей (обратная совместимость)
    const legacyMinutes = 
      article.read_time_minutes ??
      article.read_time ??
      (article as any).read_minutes ??
      (article as any).readTime;
    
    if (typeof legacyMinutes === 'number' && legacyMinutes > 0) {
      return Math.max(1, Math.round(legacyMinutes * 2) / 2);
    }

    // Если нет данных о времени, не показываем его
    return 0;
  }

  const formatReadMinutes = (minutes: number) => (Number.isInteger(minutes) ? minutes : minutes.toFixed(1))

  const viewsCount =
    article.views ??
    article.views_count ??
    article.view_count ??
    article.viewsCount ??
    article.stats?.views ??
    0

  const handleToggleBookmark = useCallback(async () => {
    if (!user) {
      toast.warning(t('article.authRequired'), {
        description: t('article.authRequiredToBookmark'),
      })
      return
    }
    try {
      const result = await toggleBookmarkApi(article.id)
      setIsBookmarked(result.isBookmarked)
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    } catch (error) {
      toast.error(t('article.bookmarkError'), {
        description: t('article.bookmarkErrorDescription'),
      })
    }
  }, [article.id, queryClient, t, user])

  const handleShareFromCard = useCallback(async () => {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}/community/articles/${article.id}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          url,
        })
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
      toast.error(t('article.shareFailed'), {
        description: t('article.shareFailedDescription'),
      })
    }
  }, [article.id, article.title, t])

  return (
    <div className="flex w-full items-stretch gap-2">
      {/* ВРЕМЕННЫЙ БЛОК ДЛЯ ОТЛАДКИ */}
      <div style={{ 
        position: 'fixed', 
        top: '10px', 
        right: '10px', 
        background: 'red', 
        color: 'white', 
        padding: '10px', 
        zIndex: 9999,
        fontSize: '12px'
      }}>
        DEBUG: {article.id}<br/>
        Raw: {rawPreview?.substring(0, 50)}...<br/>
        Src: {previewSrc?.substring(0, 50)}...<br/>
        HidePreview: {hidePreview ? 'TRUE' : 'FALSE'}<br/>
        Loaded: {previewLoaded ? 'TRUE' : 'FALSE'}<br/>
        Error: {previewError ? 'TRUE' : 'FALSE'}<br/>
        URL Status: {urlStatus}<br/>
        Full URL: {previewSrc}
      </div>
      <Card
        className="group relative flex-1 min-w-0 overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-colors duration-0 cursor-pointer hover:bg-surface-hover/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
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
      {/* Header: padding from design tokens (--card-padding-*) */}
      <header
        className="flex items-center justify-between gap-3 px-[var(--card-padding-inline)] py-[var(--card-padding-block)]"
        onClick={(e) => e.stopPropagation()}
      >
        <UserCardPopover
          user={{
            uuid: article.author?.uuid != null ? String(article.author.uuid) : undefined,
            id: article.author?.id != null ? String(article.author.id) : article.author?.uuid != null ? String(article.author.uuid) : undefined,
            username: authorName || article.author?.username || '',
            tag: article.author?.tag,
            avatar_url: article.author?.avatar_url,
          }}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              to={article.author?.uuid ? getProfilePath(realmSlug as any, article.author.uuid) : '#'}
              className="shrink-0 rounded-[var(--radius-sm)] ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              onClick={(e) => e.stopPropagation()}
            >
              <Avatar className="h-10 w-10 rounded-[var(--radius-md)] border border-border/60">
                {article.author?.avatar_url ? (
                  <AvatarImage src={normalizeR2Url(article.author.avatar_url) ?? undefined} alt="" className="rounded-[var(--radius-md)]" />
                ) : null}
                <AvatarFallback className="rounded-[var(--radius-md)] text-sm font-medium text-muted-foreground">
                  {authorName.slice(0, 2).toUpperCase() || '?'}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
              <p className="font-semibold text-foreground truncate leading-tight">{authorName}</p>
              <ArticleCardMeta
                hubs={article.hubs?.slice(0, MAX_ARTICLE_HUBS)}
                createdAt={article.createdAt}
                formatRelativeTime={formatRelativeTime}
                compact={false}
                showHubs={false}
              />
            </div>
          </div>
        </UserCardPopover>
        <div className="flex shrink-0 items-center justify-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 min-w-[44px] min-h-[44px] rounded-[var(--radius-md)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 transition-opacity"
                aria-label={t('common.moreOptions') || 'More options'}
                onClick={(e) => e.stopPropagation()}
              >
                <DotsThreeOutlineVertical className="h-5 w-5" weight="fill" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={() => onArticleClick?.(article.id)}>
                {t('article.open') ?? 'Open article'}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleShareFromCard}>
                {t('article.actions.share')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleToggleBookmark}>
                {isBookmarked ? t('article.actions.unsave') : t('article.actions.save')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

        <div className="flex flex-col flex-1 min-h-0">
        {/* Body: padding from tokens; section gap from --card-section-gap (8px grid) */}
        <div className="px-[var(--card-padding-inline)] pt-0 pb-0 space-y-[var(--card-section-gap)]">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight line-clamp-2 group-hover:text-primary transition-colors break-words overflow-wrap-anywhere word-break-break-word" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
            {article.title}
          </h2>

          {(article.excerpt || article.content) && (
            <p className="text-muted-foreground leading-relaxed line-clamp-3">
              {article.excerpt ?? stripHtml(String(article.content || ''))}
            </p>
          )}

          <div className="flex items-center gap-4 flex-wrap">
            {realmSlugOverride && (
              <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 font-medium text-muted-foreground">
                {t(`realms.${realmSlugOverride}`)}
              </Badge>
            )}
            {article.publicationType && (
              <Badge className="bg-primary/5 text-primary text-[10px] sm:text-xs px-2.5 py-0.5 font-semibold capitalize border border-transparent hover:bg-primary/10">
                {t(`createArticle.publicationTypeOptions.${article.publicationType}`)}
              </Badge>
            )}
            {article.difficulty && (
              <Badge variant="secondary" className="bg-primary/5 text-primary text-[10px] sm:text-xs px-2.5 py-0.5 font-semibold capitalize border border-transparent hover:bg-primary/10">
                {t(`createArticle.difficultyOptions.${getDifficultyKey(article.difficulty)}`)}
              </Badge>
            )}
            {getReadMinutes() > 0 && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="h-4 w-4 shrink-0" />
                <span>{formatReadMinutes(getReadMinutes())} {t('article.readTime')}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Eye className="h-4 w-4 shrink-0" />
              <span className="font-medium">{viewsCount}</span>
            </div>
            <ArticleCardActions
              articleId={article.id}
              title={article.title}
              commentsCount={article.commentsCount}
              isBookmarked={isBookmarked}
              onToggleBookmark={handleToggleBookmark}
              onShare={handleShareFromCard}
              onOpenComments={() => onArticleClick?.(article.id)}
              onOpenArticle={() => onArticleClick?.(article.id)}
              vertical={false}
            />
          </div>

          {(article.hubs?.length ?? 0) > 0 && (
            <ArticleCardMeta
              hubs={article.hubs?.slice(0, MAX_ARTICLE_HUBS)}
              createdAt={article.createdAt}
              formatRelativeTime={formatRelativeTime}
              compact={false}
              showTime={false}
            />
          )}

          {!hidePreview && (
            <>
              {/* ВРЕМЕННЫЙ ТЕСТ - максимально простой img */}
              <img 
                src={previewSrc} 
                alt="test"
                width="200"
                height="200"
              />
              {/* Оригинальный компонент */}
              {/*
              <ArticleCardPreview
                src={previewSrc}
                alt=""
                title={article.title}
                loaded={previewLoaded}
                error={previewError}
                onLoad={() => setPreviewLoaded(true)}
                onError={() => setPreviewError(true)}
                compact={false}
                showTime={false}
              />
              */}
            </>
          )}

          <ArticleCardTags
            tags={article.tags}
            maxVisible={4}
            onTagClick={onTagClick}
            ariaLabelForTag={(tag) => t('article.filterByTag', { tag }) || `Tag: ${tag}`}
          />
        </div>

          {/* Footer: только реакции */}
          <footer
            className="px-[var(--card-padding-inline)] py-[var(--card-padding-block)] shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <ReactionBar
              userReaction={article.userReaction ?? null}
              reactionCounts={article.reaction_counts}
              onReact={handleReaction}
              disabled={!user || reactMutation.isPending}
            />
          </footer>
      </div>
    </Card>
    </div>
  )
})
