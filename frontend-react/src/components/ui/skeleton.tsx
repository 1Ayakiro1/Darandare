import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-[var(--radius-sm)] bg-muted dark:bg-muted-foreground/20", className)}
      {...props}
    />
  )
}

export { Skeleton }

