import { Bookmark, MessageCircle, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import React from 'react'

interface ArticleCardActionsProps {
  articleId: string
  title: string
  commentsCount?: number
  isBookmarked?: boolean
  onToggleBookmark?: () => void
  onShare?: () => void
  onOpenComments?: () => void
  /** Vertical strip (right panel); horizontal row when false */
  vertical?: boolean
  className?: string
}

export function ArticleCardActions({
  commentsCount,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onOpenComments,
  vertical = false,
  className,
}: ArticleCardActionsProps) {
  const { t } = useTranslation()

  const handleClickBookmark: React.MouseEventHandler<HTMLButtonElement> = (e) => {
    e.stopPropagation()
    onToggleBookmark?.()
  }

  const handleClickShare: React.MouseEventHandler<HTMLButtonElement> = (e) => {
    e.stopPropagation()
    onShare?.()
  }

  const handleClickComments: React.MouseEventHandler<HTMLButtonElement> = (e) => {
    e.stopPropagation()
    onOpenComments?.()
  }

  const showCommentsCount = typeof commentsCount === 'number' && commentsCount > 0

  return (
    <div
      className={cn(
        'hidden lg:flex shrink-0',
        vertical ? 'flex-col items-center gap-1 w-12' : 'items-center gap-1.5',
        className
      )}
      role="group"
      aria-label={t('common.actions') || 'Actions'}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(
          'rounded-[var(--radius-md)] text-muted-foreground hover:text-foreground hover:bg-muted/60',
          vertical ? 'h-9 w-9' : 'h-8 w-8'
        )}
        aria-label={isBookmarked ? t('article.actions.unsave') : t('article.actions.save')}
        aria-pressed={isBookmarked ?? false}
        onClick={handleClickBookmark}
      >
        <Bookmark
          className={cn(
            'h-4 w-4',
            isBookmarked && 'fill-current'
          )}
        />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(
          'rounded-[var(--radius-md)] text-muted-foreground hover:text-foreground hover:bg-muted/60',
          vertical ? 'h-9 w-9' : 'h-8 w-8'
        )}
        aria-label={t('article.actions.share')}
        onClick={handleClickShare}
      >
        <Share2 className="h-4 w-4" />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(
          'rounded-[var(--radius-md)] text-muted-foreground hover:text-foreground hover:bg-muted/60',
          vertical ? 'h-auto min-h-9 flex-col gap-0.5 py-1.5' : 'h-8 w-8'
        )}
        aria-label={t('article.actions.comments')}
        onClick={handleClickComments}
      >
        {vertical ? (
          <span className="flex flex-col items-center gap-1">
            <MessageCircle className="h-4 w-4 shrink-0" />
            {showCommentsCount && (
              <span className="tabular-nums text-[11px] leading-none text-muted-foreground">
                {commentsCount}
              </span>
            )}
          </span>
        ) : (
          <span className="flex items-center justify-center gap-1">
            <MessageCircle className="h-4 w-4" />
            {showCommentsCount && (
              <span className="ml-1 text-[11px] leading-none tabular-nums text-muted-foreground">
                {commentsCount}
              </span>
            )}
          </span>
        )}
      </Button>
    </div>
  )
}
