import type { ReactNode } from 'react'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export interface SettingsRowProps {
  label: string
  description?: string
  toggle?: {
    value: boolean
    onChange: (checked: boolean) => void
    disabled?: boolean
  }
  separator?: boolean
  children?: ReactNode
}

export function SettingsRow({
  label,
  description,
  toggle,
  separator,
  children,
}: SettingsRowProps) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 py-3',
        separator && 'border-b border-border/50'
      )}
    >
      <div className="space-y-0.5 min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {children}
        {toggle && (
          <Switch
            checked={toggle.value}
            onCheckedChange={toggle.onChange}
            disabled={toggle.disabled}
          />
        )}
      </div>
    </div>
  )
}
