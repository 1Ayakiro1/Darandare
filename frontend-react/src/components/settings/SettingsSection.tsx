import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface SettingsSectionProps {
  title?: string
  description?: string
  children: ReactNode
  className?: string
}

export function SettingsSection({
  title,
  description,
  children,
  className,
}: SettingsSectionProps) {
  return (
    <section className={cn('space-y-3', className)}>
      {title ? (
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      ) : null}
      {children}
    </section>
  )
}
