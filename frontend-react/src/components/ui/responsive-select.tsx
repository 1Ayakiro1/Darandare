import * as React from 'react'
import { CaretDown } from '@phosphor-icons/react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { cn } from '@/lib/utils'

export interface ResponsiveSelectOption {
  value: string
  label: string
}

interface ResponsiveSelectProps {
  value: string
  onValueChange: (value: string) => void
  options: ResponsiveSelectOption[]
  placeholder?: string
  label?: string
  triggerClassName?: string
}

/**
 * Responsive Select: Sheet-based picker on mobile, Radix Select on desktop.
 * Fixes touch/portal issues on mobile devices.
 */
export function ResponsiveSelect({
  value,
  onValueChange,
  options,
  placeholder,
  label,
  triggerClassName,
}: ResponsiveSelectProps) {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  const [sheetOpen, setSheetOpen] = React.useState(false)

  const selectedLabel = options.find((o) => o.value === value)?.label ?? placeholder

  if (isMobile) {
    return (
      <>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className={cn(
            'flex h-10 w-full items-center justify-between border border-input bg-background px-3 py-2 text-sm ring-offset-background rounded-[var(--radius-sm)] touch-manipulation',
            'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            triggerClassName
          )}
          style={{ borderRadius: 'var(--radius-sm)' }}
        >
          <span className={cn(!selectedLabel && 'text-muted-foreground')}>
            {selectedLabel || placeholder}
          </span>
          <CaretDown size={16} className="opacity-50" />
        </button>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="bottom" className="max-h-[85dvh] flex flex-col">
            <SheetHeader>
              <SheetTitle>{label || placeholder || 'Выберите'}</SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto py-4 -mx-6 px-6">
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onValueChange(option.value)
                    setSheetOpen(false)
                  }}
                  className={cn(
                    'w-full flex items-center gap-3 py-3 px-4 text-left rounded-[var(--radius-md)] transition-colors min-h-[44px]',
                    option.value === value
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'hover:bg-surface-hover'
                  )}
                >
                  {option.value === value && (
                    <span className="text-primary font-bold" aria-hidden>✓</span>
                  )}
                  <span className="flex-1">{option.label}</span>
                </button>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </>
    )
  }

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={cn(triggerClassName)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
