import { Skeleton } from '@/components/ui/skeleton'

export function ArticleContentSkeleton({ loadingLabel }: { loadingLabel?: string }) {
  return (
    <div className="space-y-4" role="status" aria-busy>
      {loadingLabel && <span className="sr-only">{loadingLabel}</span>}
      <Skeleton className="h-4 w-full max-w-full" />
      <Skeleton className="h-4 w-full max-w-[95%]" />
      <Skeleton className="h-4 w-full max-w-[98%]" />
      <Skeleton className="h-4 w-full max-w-[90%]" />
      <Skeleton className="h-4 w-full max-w-[70%]" />
      <div className="pt-2" />
      <Skeleton className="h-4 w-full max-w-full" />
      <Skeleton className="h-4 w-full max-w-[88%]" />
      <Skeleton className="h-4 w-full max-w-[94%]" />
      <div className="pt-2" />
      <Skeleton className="h-4 w-full max-w-[60%]" />
    </div>
  )
}
