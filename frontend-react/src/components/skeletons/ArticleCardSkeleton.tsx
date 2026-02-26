import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function ArticleCardSkeleton() {
  return (
    <Card className="rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none overflow-hidden flex flex-col" style={{ borderRadius: 'var(--radius-md)' }}>
      <header className="flex items-start justify-between gap-3 p-4 pb-2">
        <div className="flex min-w-0 flex-1 gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-[var(--radius-md)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <div className="flex items-center gap-1.5 flex-wrap">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Skeleton className="h-9 w-9 rounded-[var(--radius-md)] min-w-[44px] min-h-[44px]" />
        </div>
      </header>
      <div className="flex flex-1 flex-col min-h-0">
        <div className="px-4 pt-2 pb-0 space-y-4">
          <Skeleton className="h-7 w-full max-w-[90%]" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
          <Skeleton className="aspect-video w-full rounded-md" />
          <div className="flex items-center gap-2 flex-wrap">
            <Skeleton className="h-6 w-16 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-6 w-20 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-6 w-14 rounded-[var(--radius-sm)]" />
          </div>
        </div>
        <footer className="px-4 pt-4 pb-4 mt-0 border-t border-border/50 flex flex-col gap-2 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Skeleton className="h-8 w-24 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)]" />
          </div>
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="h-5 w-16 rounded-[var(--radius-sm)]" />
          </div>
        </footer>
      </div>
    </Card>
  )
}
