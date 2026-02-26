import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function ArticleCardSquareSkeleton() {
  return (
    <Card className="rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none h-full flex flex-col overflow-hidden" style={{ borderRadius: 'var(--radius-md)' }}>
      <header className="flex items-center gap-2.5 p-4 pb-2">
        <Skeleton className="h-9 w-9 shrink-0 rounded-[var(--radius-md)]" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-20" />
          <div className="flex items-center gap-1 flex-wrap">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-col min-h-0 px-4 pb-0">
        <Skeleton className="h-5 w-full mb-1.5" />
        <Skeleton className="h-5 w-4/5 mb-3" />
        <Skeleton className="h-3.5 w-full mb-3" />
        <Skeleton className="h-3.5 w-4/5 mb-3" />
        <Skeleton className="aspect-video w-full rounded-md mb-3" />
        <div className="flex items-center gap-1.5 flex-wrap mt-auto">
          <Skeleton className="h-5 w-14 rounded-[var(--radius-sm)]" />
          <Skeleton className="h-5 w-20 rounded-[var(--radius-sm)]" />
        </div>
      </div>
      <footer className="px-4 py-3 mt-auto border-t border-border/50 flex items-center gap-2 shrink-0">
        <Skeleton className="h-3 w-10" />
        <Skeleton className="h-3 w-14" />
      </footer>
    </Card>
  )
}
