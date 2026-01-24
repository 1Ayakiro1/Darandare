import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'

export interface SettingsRowProps {
  label: string
  description?: string
  icon?: LucideIcon
  children?: ReactNode
  /** For toggle-style rows */
  toggle?: {
    value: boolean
    onChange: (value: boolean) => void
    disabled?: boolean
  }
  /** Show border separator below */
  separator?: boolean
  className?: string
}

/**
 * Universal settings row with label, description, and control area.
 * Supports either custom children or a toggle switch.
 */
export function SettingsRow({
  label,
  description,
  icon: Icon,
  children,
  toggle,
  separator = false,
  className,
}: SettingsRowProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 py-3',
        separator && 'border-b border-border/40',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {Icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30">
            <Icon className="h-4 w-4 text-muted-foreground" />
          </div>
        )}
        <div className="space-y-0.5 min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{label}</p>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      <div className="shrink-0">
        {toggle ? (
          <Switch
            checked={toggle.value}
            onCheckedChange={toggle.onChange}
            disabled={toggle.disabled}
          />
        ) : (
          children
        )}
      </div>
    </div>
  )
}
