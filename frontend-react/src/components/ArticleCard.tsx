import { Calendar, Clock, User, Eye, ImageOff, XCircle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'
import { Badge } from '@/components/ui/badge'
import type { Article } from '@/types/article'
import { useTranslation } from '@/hooks/useTranslation'
import { memo, useEffect, useRef, useState } from 'react'
import { getUserProfileMinimal } from '@/api/profile'

interface ArticleCardProps {
  article: Article
  onTagClick?: (tag: string) => void
  onArticleClick?: (articleId: string) => void
  onMouseEnter?: () => void
  hidePreview?: boolean
}

export const ArticleCard = memo(function ArticleCard({
  article,
  onTagClick,
  onArticleClick,
  onMouseEnter,
  hidePreview = false,
}: ArticleCardProps) {
  const { t } = useTranslation()
  const [authorProfile, setAuthorProfile] = useState<any>(null)
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const lastPreviewUrlRef = useRef<string | undefined>(article.previewImage)

  // Сброс только при реальной смене URL превью (не при перерендере с тем же URL)
  useEffect(() => {
    if (lastPreviewUrlRef.current !== article.previewImage) {
      lastPreviewUrlRef.current = article.previewImage
      setPreviewLoaded(false)
      setPreviewError(false)
    }
  }, [article.previewImage])

  // Получаем актуальный профиль автора по UID
  useEffect(() => {
    const fetchAuthorProfile = async () => {
      if (article.author?.id) {
        const profile = await getUserProfileMinimal(article.author.id)
        setAuthorProfile(profile)
      }
    }
    fetchAuthorProfile()
  }, [article.author?.id])

  // Приоритет: username из данных статьи > username из профиля > nickname из профиля > nickname из статьи
  const authorName =
    article.author.username?.trim() ||
    authorProfile?.username?.trim() ||
    authorProfile?.nickname?.trim() ||
    article.author.nickname?.trim() ||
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

          {article.excerpt && (
            <p className="text-muted-foreground leading-relaxed line-clamp-2">
              {article.excerpt}
            </p>
          )}

          {(hidePreview || !article.previewImage) && article.excerpt === undefined && (
            <p className="text-muted-foreground leading-relaxed line-clamp-3">
              {article.content.slice(0, 150)}…
            </p>
          )}

          {article.tags.length > 0 && (
            <div className="flex items-start gap-2 flex-wrap">
              {article.tags.slice(0, 4).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="rounded-full text-[10px] sm:text-xs px-2.5 py-0.5 font-medium bg-muted/40 text-muted-foreground cursor-pointer transition-all duration-200 break-words overflow-wrap-anywhere hover:bg-primary/10 hover:text-primary hover:scale-105"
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
                <Badge
                  variant="secondary"
                  className="rounded-full text-[10px] sm:text-xs px-2.5 py-0.5 font-medium bg-muted/40 text-muted-foreground border-transparent"
                >
                  +{article.tags.length - 4}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Footer: smaller gap (mt-2) to reduce excess bottom space; py-4 keeps footer area comfortable */}
        <footer className="mt-2 px-6 py-4 border-t border-border/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Eye className="h-4 w-4" />
              <span className="font-medium">{viewsCount}</span>
            </div>
          </div>
          {article.difficulty && (
            <Badge variant="secondary" className="rounded-full bg-muted/40 text-muted-foreground text-[10px] sm:text-xs px-2.5 py-0.5 font-medium capitalize border-none">
              {t(`createArticle.difficultyOptions.${getDifficultyKey(article.difficulty)}`)}
            </Badge>
          )}
        </footer>
      </div>
    </Card>
  )
})
