import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ToggleRowProps {
  label: string
  description: string
  icon?: LucideIcon
  value: boolean
  onChange: (next: boolean) => void
  meta?: ReactNode
  disabled?: boolean
}

export function ToggleRow({ label, description, icon: Icon, value, onChange, meta, disabled }: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 sm:gap-4 rounded-lg border border-border/60 bg-background p-3 sm:p-4 shadow-sm">
      <div className="space-y-1 min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-foreground">
          {Icon && <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground shrink-0" />}
          <span className="break-words">{label}</span>
        </div>
        <p className="text-[10px] sm:text-xs text-muted-foreground break-words">{description}</p>
        {meta && <div className="pt-1 text-[10px] sm:text-xs text-muted-foreground/90">{meta}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => !disabled && onChange(!value)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
          value ? 'border-primary bg-primary/80' : 'border-border bg-muted',
          disabled && 'pointer-events-none opacity-60'
        )}
      >
        <span
          className={cn(
            'inline-block h-5 w-5 rounded-full bg-background shadow-sm transition-transform',
            value ? 'translate-x-5' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  )
}
