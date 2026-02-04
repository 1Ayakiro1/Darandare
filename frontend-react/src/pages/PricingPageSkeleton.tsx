import { Skeleton } from '@/components/ui/skeleton'

export function PricingPageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Skeleton className="h-9 w-20 rounded-md" />
            <Skeleton className="hidden h-5 w-px sm:block" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-9 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
          </div>
        </div>
      </header>

      <main className="container px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <section className="mx-auto max-w-3xl space-y-4 text-center">
          <Skeleton className="mx-auto h-6 w-32 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="mx-auto h-10 w-64 sm:w-80" />
            <Skeleton className="mx-auto h-10 w-48 sm:w-56" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Skeleton className="h-11 w-24 rounded-lg" />
            <Skeleton className="h-11 w-28 rounded-lg" />
            <Skeleton className="h-11 w-20 rounded-lg" />
          </div>
        </section>

        <section className="mt-8 sm:mt-10 lg:mt-12">
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-lg border-2 border-border/40 bg-muted/15 p-6"
              >
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="mt-4 h-6 w-24" />
                <Skeleton className="mt-1 h-4 w-full" />
                <Skeleton className="mt-4 h-9 w-20" />
                <Skeleton className="mt-6 h-11 w-full rounded-md" />
                <Skeleton className="mt-4 h-px w-full" />
                <div className="mt-4 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10 space-y-4 sm:mt-12 lg:mt-14">
          <Skeleton className="mx-auto h-7 w-48" />
          <div className="mx-auto max-w-2xl space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
