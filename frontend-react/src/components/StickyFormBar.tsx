/**
 * Sticky bottom bar for create/edit forms. Full width, sticks to bottom (above bottom nav on mobile).
 * Inner content is a 2-column grid so two actions can split width 50/50.
 * Optional: hide on mobile when scrolling down (pass visible/ariaHidden from useHideBarOnScrollDown).
 */
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface StickyFormBarProps {
  children: ReactNode
  /** When false, bar is translated off-screen on mobile. Default true. */
  visible?: boolean
  /** Set when bar is hidden for a11y (e.g. aria-hidden={isMobile && !stickyBarVisible}). */
  'aria-hidden'?: boolean
  className?: string
}

/** Break out of parent container padding (main.container px-4 sm:px-6, py-6) so bar is edge-to-edge. */
const STICKY_BAR_CLASSES = [
  'sticky bottom-0 z-10 min-h-[44px] shrink-0',
  'w-[calc(100%+2rem)] sm:w-[calc(100%+3rem)]',
  'mt-8 pt-4 sm:mt-6 sm:pt-3',
  'pb-[max(0.75rem,env(safe-area-inset-bottom))]',
  '-mx-4 sm:-mx-6 -mb-6',
  'bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80',
  'border-t border-border/80 shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.25)]',
  'transition-transform duration-200 ease-out motion-reduce:transition-none',
]

export function StickyFormBar({
  children,
  visible = true,
  'aria-hidden': ariaHidden,
  className,
}: StickyFormBarProps) {
  return (
    <div
      aria-hidden={ariaHidden}
      className={cn(
        ...STICKY_BAR_CLASSES,
        !visible && 'translate-y-full',
        className
      )}
    >
      <div className="container grid min-h-[44px] shrink-0 grid-cols-2 gap-2 sm:gap-4 px-4 sm:px-6">
        {children}
      </div>
    </div>
  )
}
