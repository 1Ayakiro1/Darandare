import type { ReactNode, KeyboardEvent } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface AppearanceOptionCardProps {
  active: boolean
  leading: ReactNode
  label: string
  description: string
  onSelect: () => void
  preview?: ReactNode
  footer?: ReactNode
  disabled?: boolean
}

export function AppearanceOptionCard({
  active,
  leading,
  label,
  description,
  onSelect,
  preview,
  footer,
  disabled,
}: AppearanceOptionCardProps) {
  const handleActivate = () => {
    if (disabled) return
    onSelect()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect()
    }
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative flex h-full cursor-pointer flex-col gap-2 sm:gap-3 border p-3 sm:p-4 text-left transition hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-0 focus-visible:ring-0',
        disabled && 'pointer-events-none opacity-60',
        active && 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/40'
      )}
      style={{
        borderRadius: 'var(--radius-md)',
      }}
    >
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div
            className="flex size-9 sm:size-11 shrink-0 items-center justify-center border border-border/60 bg-background shadow-sm"
            style={{
              borderRadius: 'var(--radius-sm)',
            }}
          >
            {leading}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-semibold break-words">{label}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground break-words">{description}</p>
          </div>
        </div>
        {active && <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary shrink-0" />}
      </div>
      {preview ? (
        <div
          className="mt-auto border border-dashed bg-background/60 p-3 text-xs text-muted-foreground"
          style={{
            borderRadius: 'var(--radius-sm)',
          }}
        >
          {preview}
        </div>
      ) : null}
      {footer ? <div className="text-xs text-muted-foreground">{footer}</div> : null}
    </div>
  )
}
