import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-sm bg-muted dark:bg-muted-foreground/20", className)}
      style={{
        borderRadius: 'var(--radius-sm)',
      }}
      {...props}
    />
  )
}

export { Skeleton }

