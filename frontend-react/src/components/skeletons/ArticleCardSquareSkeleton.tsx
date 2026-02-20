import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function ArticleCardSquareSkeleton() {
  return (
    <Card className="border border-border/60 bg-surface-subtle h-full flex flex-col overflow-hidden">
      <Skeleton className="aspect-video w-full rounded-none shrink-0 border-b border-border/50" />
      <div className="flex flex-1 flex-col min-h-0">
        <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-0 space-y-2 sm:space-y-3 flex-1 min-h-0">
          <div className="space-y-2">
            <Skeleton className="h-5 sm:h-6 w-full" />
            <Skeleton className="h-5 sm:h-6 w-5/6" />
            <Skeleton className="h-3.5 sm:h-4 w-full mt-1 sm:mt-2" />
            <Skeleton className="h-3.5 sm:h-4 w-4/5" />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Skeleton className="h-5 w-14 sm:w-16 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-5 w-20 rounded-[var(--radius-sm)]" />
          </div>
        </div>
        <footer className="mt-2 px-4 sm:px-5 py-3 border-t border-border/50 flex items-center justify-between shrink-0">
          <Skeleton className="h-3 w-12 sm:w-16" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-14 sm:w-16" />
            <Skeleton className="h-3 w-10 sm:w-12" />
          </div>
        </footer>
      </div>
    </Card>
  )
}
