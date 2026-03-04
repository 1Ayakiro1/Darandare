import {
  BookmarkSimple,
  ChatsTeardrop,
  DotsThreeOutlineVertical,
  ShareNetwork,
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import React from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface ArticleCardActionsProps {
  articleId: string
  title: string
  commentsCount?: number
  isBookmarked?: boolean
  onToggleBookmark?: () => void
  onShare?: () => void
  onOpenComments?: () => void
  onOpenArticle?: () => void
  /** Vertical strip (right panel); horizontal row when false */
  vertical?: boolean
  /** Compact size for grid cards */
  compact?: boolean
  className?: string
}

export function ArticleCardActions({
  articleId,
  commentsCount,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onOpenComments,
  onOpenArticle,
  vertical = false,
  compact = false,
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

  const handleCopyLinkFromMenu = async () => {
    if (typeof window === 'undefined') return
    try {
      await navigator.clipboard?.writeText(`${window.location.origin}/community/articles/${articleId}`)
    } catch {
      // ignore copy errors; menu is a convenience
    }
  }

  const showCommentsCount = typeof commentsCount === 'number' && commentsCount > 0

  // Горизонтальный вариант: только кнопка комментариев
  if (!vertical) {
    return (
      <div className={cn('flex items-center text-muted-foreground', className)}>
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[var(--radius-sm)]',
            compact ? 'text-xs' : 'text-sm'
          )}
          aria-label={t('article.actions.comments')}
          onClick={handleClickComments}
        >
          <ChatsTeardrop className={cn('shrink-0', compact ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
          {showCommentsCount && (
            <span
              className={cn(
                'tabular-nums leading-none text-muted-foreground',
                compact ? 'text-xs' : 'text-sm'
              )}
            >
              {commentsCount}
            </span>
          )}
        </button>
      </div>
    )
  }

  return (
    <div
      className={cn(
        vertical ? 'hidden lg:flex shrink-0' : 'flex items-center gap-1.5',
        vertical
          ? 'h-full flex-col items-stretch w-11 bg-surface-subtle/80 border border-border/50 rounded-[var(--radius-md)] py-[var(--card-padding-block)]'
          : 'items-center gap-1.5',
        className
      )}
      role="group"
      aria-label={t('common.actions') || 'Actions'}
    >
      {vertical && (
        <div className="flex items-start justify-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-[var(--radius-md)] text-muted-foreground hover:text-foreground hover:bg-muted/60"
                aria-label={t('common.moreOptions') || 'More options'}
                onClick={(e) => e.stopPropagation()}
              >
                <DotsThreeOutlineVertical className="h-4 w-4" weight="fill" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="left" sideOffset={4} onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={() => onOpenArticle?.()}>
                {t('article.open') ?? 'Open article'}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleCopyLinkFromMenu}>
                {t('article.copyLink') ?? 'Copy link'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <div
        className={cn(
          'flex items-center gap-1.5',
          vertical && 'mt-auto flex-col items-center gap-[var(--card-section-gap)]'
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            'rounded-[var(--radius-md)] text-muted-foreground hover:text-foreground hover:bg-muted/60 shrink-0',
            vertical ? 'h-9 min-h-9 w-9 min-w-9' : 'h-8 w-8'
          )}
          aria-label={isBookmarked ? t('article.actions.unsave') : t('article.actions.save')}
          aria-pressed={isBookmarked ?? false}
          onClick={handleClickBookmark}
        >
          <BookmarkSimple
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
            'rounded-[var(--radius-md)] text-muted-foreground hover:text-foreground hover:bg-muted/60 shrink-0',
            vertical ? 'h-9 min-h-9 w-9 min-w-9' : 'h-8 w-8'
          )}
          aria-label={t('article.actions.share')}
          onClick={handleClickShare}
        >
          <ShareNetwork className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            'rounded-[var(--radius-md)] text-muted-foreground hover:text-foreground hover:bg-muted/60 shrink-0',
            vertical ? 'h-9 min-h-9 w-9 min-w-9' : 'h-8 w-8'
          )}
          aria-label={t('article.actions.comments')}
          onClick={handleClickComments}
        >
          {vertical ? (
            <span className="flex flex-col items-center gap-1">
              <ChatsTeardrop className="h-4 w-4 shrink-0" />
              {showCommentsCount && (
                <span className="tabular-nums text-[10px] leading-tight text-muted-foreground/70">
                  {commentsCount}
                </span>
              )}
            </span>
          ) : (
            <span className="flex items-center justify-center gap-1">
              <ChatsTeardrop className="h-4 w-4" />
              {showCommentsCount && (
                <span className="ml-1 text-[10px] leading-none tabular-nums text-muted-foreground/70">
                  {commentsCount}
                </span>
              )}
            </span>
          )}
        </Button>
      </div>
    </div>
  )
}
