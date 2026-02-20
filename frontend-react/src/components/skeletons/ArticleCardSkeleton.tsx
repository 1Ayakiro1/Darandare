import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function ArticleCardSkeleton() {
  return (
    <Card className="border border-border/60 bg-surface-subtle overflow-hidden flex flex-col">
      <Skeleton className="aspect-video w-full rounded-none shrink-0 border-b border-border/50" />
      <div className="flex flex-1 flex-col min-h-0">
        <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-0 space-y-3 sm:space-y-4">
          <div className="space-y-2 sm:space-y-3">
            <Skeleton className="h-6 sm:h-7 w-full max-w-[85%]" />
            <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
              <Skeleton className="h-3.5 w-20 sm:w-24" />
              <Skeleton className="h-3.5 w-16 sm:w-20" />
              <Skeleton className="h-3.5 w-14 sm:w-16" />
            </div>
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="flex items-center gap-2 flex-wrap">
            <Skeleton className="h-6 w-16 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-6 w-20 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-6 w-14 rounded-[var(--radius-sm)]" />
          </div>
        </div>
        <footer className="mt-2 px-4 sm:px-6 py-3 sm:py-4 border-t border-border/50 flex items-center justify-between shrink-0">
          <Skeleton className="h-3.5 w-16 sm:w-20" />
          <Skeleton className="h-5 w-16 sm:w-20 rounded-[var(--radius-sm)]" />
        </footer>
      </div>
    </Card>
  )
}
