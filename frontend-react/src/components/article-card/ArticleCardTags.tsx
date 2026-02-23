/**
 * Shared article tags row: Badge list with optional "+N" overflow.
 * Used by ArticleCard and ArticleCardSquare.
 */
import { Badge } from '@/components/ui/badge'

export interface ArticleCardTagsProps {
  tags: string[]
  maxVisible: number
  onTagClick?: (tag: string) => void
  /** i18n: (tag) => aria-label for filter by tag */
  ariaLabelForTag: (tag: string) => string
  className?: string
}

const badgeBaseClass =
  'inline-flex items-center rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'

export function ArticleCardTags({
  tags,
  maxVisible,
  onTagClick,
  ariaLabelForTag,
  className = '',
}: ArticleCardTagsProps) {
  if (tags.length === 0) return null

  const visible = tags.slice(0, maxVisible)
  const overflow = tags.length - maxVisible

  return (
    <div className={`flex items-start gap-2 flex-wrap ${className}`.trim()}>
      {visible.map((tag) => (
        <Badge
          key={tag}
          variant="secondary"
          className={`${badgeBaseClass} cursor-pointer hover:bg-primary/20`}
          onClick={(e) => {
            e.stopPropagation()
            onTagClick?.(tag)
          }}
          aria-label={ariaLabelForTag(tag)}
        >
          {tag}
        </Badge>
      ))}
      {overflow > 0 && (
        <Badge
          variant="secondary"
          className={`${badgeBaseClass} cursor-default`}
        >
          +{overflow}
        </Badge>
      )}
    </div>
  )
}
