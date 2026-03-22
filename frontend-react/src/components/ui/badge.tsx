import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center border px-2.5 py-0.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring-secondary,var(--ring)))] focus:ring-offset-2 whitespace-normal",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary/90 text-primary-foreground hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary/60 text-secondary-foreground hover:bg-secondary/80 hover:text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive/90 text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, style, ...props }: BadgeProps) {
  return (
    <div 
      className={cn(badgeVariants({ variant }), "rounded-[var(--radius-xs)]", className)} 
      style={{
        borderRadius: 'var(--radius-xs)',
        ...style,
      }}
      {...props} 
    />
  )
}

export { Badge, badgeVariants }

