'use client'

import * as React from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

export interface PillsOption<T extends string> {
  value: T
  label: React.ReactNode
  /** Optional suffix (e.g. discount) */
  suffix?: React.ReactNode
}

export interface PillsGroupProps<T extends string> {
  options: PillsOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Unique layoutId for shared layout animation (each group needs its own) */
  layoutId?: string
  /** Wrapper class — default: scrollable pills row */
  className?: string
  /** Whether to use compact spacing (for inline in cards) */
  compact?: boolean
  /** Inline mode — no scroll container, simple flex (for inside cards) */
  inline?: boolean
  /** Alignment: center (default) or start (left) */
  align?: 'center' | 'start'
  /** Unselected pill style: default (bg-muted/50) or card (bg-surface-subtle, как карточки сайдбара) */
  unselectedVariant?: 'default' | 'card'
  /** When true, no bottom margin (for toolbar row alignment) */
  noBottomMargin?: boolean
}

export function PillsGroup<T extends string>({
  options,
  value,
  onChange,
  layoutId = 'pills',
  className,
  compact = false,
  inline = false,
  align = 'center',
  unselectedVariant = 'default',
  noBottomMargin = false,
}: PillsGroupProps<T>) {
  return (
    <div
      className={cn(
        inline
          ? 'flex flex-wrap gap-2'
          : 'relative -mx-2 flex gap-2 overflow-x-auto px-2 pb-1 scrollbar-hide sm:mx-0 sm:flex-wrap sm:px-0',
        !inline && (align === 'center' ? 'justify-start sm:justify-center' : 'justify-start'),
        !inline && !noBottomMargin && (compact ? 'mb-4 sm:mb-4' : 'mb-6 sm:mb-8'),
        className
      )}
    >
      {options.map((opt) => (
        <motion.button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          aria-pressed={value === opt.value}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className={cn(
            'relative shrink-0 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium transition-colors duration-200',
            compact ? 'min-h-[36px]' : 'min-h-[40px]',
            value === opt.value
              ? 'z-10 text-primary-foreground'
              : unselectedVariant === 'card'
                ? 'bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground'
                : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          )}
        >
          {value === opt.value && (
            <motion.span
              layoutId={layoutId}
              className="absolute inset-0 z-0 rounded-[var(--radius-md)] bg-primary"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              aria-hidden
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            {opt.label}
            {opt.suffix && (
              <span
                className={cn(
                  'text-xs',
                  value === opt.value ? 'opacity-90' : 'opacity-70'
                )}
              >
                {opt.suffix}
              </span>
            )}
          </span>
        </motion.button>
      ))}
    </div>
  )
}
