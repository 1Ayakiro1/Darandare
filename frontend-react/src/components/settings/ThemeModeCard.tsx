import type { LucideIcon } from 'lucide-react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ThemeModeCardProps {
  value: string
  label: string
  icon: LucideIcon
  active: boolean
  onSelect: () => void
  preview: 'light' | 'dark' | 'system'
}

/**
 * Theme mode card with visual preview (Light/Dark/System).
 * Shows a mini dashboard preview to illustrate the theme appearance.
 */
export function ThemeModeCard({
  label,
  active,
  onSelect,
  preview,
}: ThemeModeCardProps) {
  const isDark = preview === 'dark'
  const isSystem = preview === 'system'

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-lg border',
        'transition-all duration-200 ease-out',
        'hover:border-primary/40 hover:shadow-sm hover:scale-[1.02] active:scale-[0.98]',
        active
          ? 'border-primary ring-1 ring-primary/30 shadow-sm'
          : 'border-border/60'
      )}
    >
      {/* Preview area */}
      <div
        className={cn(
          'relative aspect-[4/3] w-full overflow-hidden',
          isDark ? 'bg-zinc-800' : isSystem ? 'bg-gradient-to-r from-white to-zinc-800' : 'bg-white'
        )}
      >
        {/* Mini dashboard preview */}
        <div className="absolute inset-2 flex gap-1.5">
          {/* Sidebar */}
          <div
            className={cn(
              'w-1/4 rounded-sm',
              isDark ? 'bg-zinc-700' : isSystem ? 'bg-zinc-200' : 'bg-zinc-100'
            )}
          />
          {/* Main content area */}
          <div className="flex-1 flex flex-col gap-1.5">
            {/* Header */}
            <div
              className={cn(
                'h-3 rounded-sm flex items-center justify-end pr-1.5 gap-1',
                isDark ? 'bg-zinc-700' : isSystem ? 'bg-zinc-200' : 'bg-zinc-100'
              )}
            >
              <div
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isDark ? 'bg-primary' : 'bg-primary'
                )}
              />
            </div>
            {/* Content lines */}
            <div className="flex-1 flex flex-col gap-1 p-1">
              <div
                className={cn(
                  'h-1.5 w-3/4 rounded-full',
                  isDark ? 'bg-zinc-600' : isSystem ? 'bg-zinc-300' : 'bg-zinc-200'
                )}
              />
              <div
                className={cn(
                  'h-1.5 w-1/2 rounded-full',
                  isDark ? 'bg-zinc-600' : isSystem ? 'bg-zinc-300' : 'bg-zinc-200'
                )}
              />
              <div
                className={cn(
                  'h-1.5 w-2/3 rounded-full',
                  isDark ? 'bg-zinc-600' : isSystem ? 'bg-zinc-300' : 'bg-zinc-200'
                )}
              />
            </div>
          </div>
        </div>

        {/* Active checkmark */}
        {active && (
          <div className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <Check className="h-3 w-3" />
          </div>
        )}
      </div>

      {/* Label */}
      <div
        className={cn(
          'px-3 py-2 text-sm font-medium text-left',
          active ? 'text-foreground' : 'text-muted-foreground'
        )}
      >
        {label}
      </div>
    </button>
  )
}
