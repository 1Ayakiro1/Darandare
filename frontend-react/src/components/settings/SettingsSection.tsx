import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface SettingsSectionProps {
  title: string
  description?: string
  children: ReactNode
  className?: string
}

/**
 * Wrapper component for grouping related settings.
 * Provides a consistent layout with title, optional description, and content area.
 */
export function SettingsSection({ title, description, children, className }: SettingsSectionProps) {
  return (
    <section className={cn('space-y-4', className)}>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  )
}
