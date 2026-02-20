import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

const CARD_BASE =
  'rounded-[var(--radius-lg)] border-2 border-border/50 transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 hover:bg-surface-hover'

export function ProfileSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6 animate-pulse">
      <section className="space-y-4">
        <div className="relative overflow-hidden rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle">
          <div className="aspect-[16/9] sm:aspect-[3/1] md:aspect-[21/8] w-full bg-surface-subtle0" />
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4 sm:p-5 md:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6 lg:gap-8">
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
              <div className="h-14 w-14 rounded-[var(--radius-sm)] bg-muted shrink-0 sm:h-16 sm:w-16 md:h-[4.5rem] md:w-[4.5rem]" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-5 w-36 bg-muted rounded sm:w-44" />
                <div className="h-4 w-28 bg-muted/80 rounded" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-9 rounded-[var(--radius-sm)] bg-muted shrink-0" />
              <div className="h-9 w-24 rounded-[var(--radius-sm)] bg-muted shrink-0" />
            </div>
          </div>
        </div>
      </section>
      <div className="relative flex gap-2 overflow-x-auto pb-1">
        <Skeleton className="h-10 w-24 rounded-[var(--radius-md)] shrink-0" />
        <Skeleton className="h-10 w-28 rounded-[var(--radius-md)] shrink-0" />
        <Skeleton className="h-10 w-24 rounded-[var(--radius-md)] shrink-0" />
      </div>
      <div className="lg:hidden overflow-hidden">
        <div className="flex h-[12rem] gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden flex flex-col"
            >
              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50">
                  <Skeleton className="h-4 w-20" />
                </div>
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-2 w-3/4" />
                  <Skeleton className="h-2 w-1/2" />
                  <Skeleton className="h-2 w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className={cn(CARD_BASE, 'h-48')} />
        <div className={cn(CARD_BASE, 'h-48')} />
      </div>
    </div>
  )
}
