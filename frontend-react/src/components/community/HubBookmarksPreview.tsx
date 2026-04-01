/**
 * Hub widget: bookmarks / continue reading (for logged-in users only).
 */
import { Link } from 'react-router'
import { BookmarkSimple, CaretRight } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery } from '@tanstack/react-query'
import { getBookmarks } from '@/api/bookmarks'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function HubBookmarksPreview() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  
  const { data: bookmarks, isLoading } = useQuery({
    queryKey: ['bookmarks', 'preview'],
    queryFn: () => getBookmarks(0, 3),
    staleTime: 5 * 60 * 1000,
  })

  if (isLoading) {
    return <Skeleton className="h-[120px] w-full rounded-[var(--radius-lg)]" />
  }

  const items = bookmarks || []
  
  if (items.length === 0) return null

  return (
    <section 
      className="flex flex-col h-full rounded-[var(--radius-lg)] border-0 bg-surface-subtle shadow-none p-4 relative overflow-hidden"
      aria-label="Recent Bookmarks"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-primary/10 text-primary">
            <BookmarkSimple weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <h3 className="text-base font-semibold text-foreground leading-tight">
            {t('communityHub.widgets.bookmarks')}
          </h3>
        </div>
        
        <Link
          to={`${communityBase}/bookmarks`}
          className="text-xs font-medium text-primary hover:underline flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-[var(--radius-sm)]"
        >
          {t('communityHub.widgets.viewAllBookmarks')}
          <CaretRight size={12} />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {items.slice(0, 3).map((item) => (
          <Link
            key={item.id}
            to={`${communityBase}/articles/${item.articleId}`}
            className="group flex flex-col justify-center rounded-[var(--radius-md)] border border-border/40 bg-background/50 p-3 transition-colors hover:bg-surface-hover/80 hover:border-primary/30 min-h-[80px]"
          >
            <h4 className="text-sm font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {item.articleTitle}
            </h4>
            <span className="mt-2 text-xs text-muted-foreground line-clamp-1">
              {item.authorUsername}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
