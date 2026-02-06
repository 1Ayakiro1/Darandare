import * as React from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@/lib/utils'

interface PopoverContextValue {
  open: boolean
  setOpen: (value: boolean) => void
  triggerRef: React.MutableRefObject<HTMLElement | null>
  triggerRect: DOMRect | null
  setTriggerRect: (rect: DOMRect | null) => void
}

const PopoverContext = React.createContext<PopoverContextValue | null>(null)

interface PopoverProps {
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function Popover({ children, open: controlledOpen, onOpenChange }: PopoverProps) {
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const [internalOpen, setInternalOpen] = React.useState(false)
  const [triggerRect, setTriggerRect] = React.useState<DOMRect | null>(null)

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = React.useCallback(
    (value: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(value)
      }
      onOpenChange?.(value)
    },
    [controlledOpen, onOpenChange],
  )

  const contextValue = React.useMemo<PopoverContextValue>(
    () => ({
      open,
      setOpen,
      triggerRef,
      triggerRect,
      setTriggerRect,
    }),
    [open, setOpen, triggerRect],
  )

  return <PopoverContext.Provider value={contextValue}>{children}</PopoverContext.Provider>
}

type PopoverTriggerProps = {
  children: React.ReactElement
  asChild?: boolean
} & React.HTMLAttributes<HTMLElement>

export const PopoverTrigger = React.forwardRef<HTMLElement, PopoverTriggerProps>(function PopoverTrigger(
  { children, asChild, onClick, ...props },
  forwardedRef,
) {
  const context = React.useContext(PopoverContext)

  if (!context) {
    throw new Error('PopoverTrigger must be used within a Popover')
  }

  const { triggerRef, open, setOpen, setTriggerRect } = context

  const mergedRef = (node: HTMLElement | null) => {
    triggerRef.current = node

    if (typeof forwardedRef === 'function') {
      forwardedRef(node)
    } else if (forwardedRef) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(forwardedRef as React.MutableRefObject<any>).current = node
    }

    if (React.isValidElement(children) && 'ref' in children && children.ref) {
      if (typeof children.ref === 'function') {
        children.ref(node)
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(children.ref as React.MutableRefObject<any>).current = node
      }
    }
  }

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation()
    setTriggerRect(triggerRef.current?.getBoundingClientRect() ?? null)
    setOpen(!open)
    onClick?.(event)
    if (React.isValidElement(children)) {
      const childProps = children.props as React.HTMLAttributes<HTMLElement>
      childProps.onClick?.(event)
    }
  }

  if (asChild && React.isValidElement(children)) {
    const childProps = children.props as React.HTMLAttributes<HTMLElement>
    return React.cloneElement(children, {
      ...childProps,
      ...props,
      ref: mergedRef,
      onClick: handleClick,
    })
  }

  return (
    <button ref={mergedRef as React.Ref<HTMLButtonElement>} onClick={handleClick} {...props}>
      {children}
    </button>
  )
})

type PopoverContentProps = React.HTMLAttributes<HTMLDivElement> & {
  side?: 'top' | 'bottom' | 'left' | 'right'
  align?: 'start' | 'center' | 'end'
  sideOffset?: number
  collisionPadding?: number
}

export const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(function PopoverContent(
  { className, children, side = 'bottom', align = 'center', sideOffset = 6, collisionPadding = 8, style, ...props },
  ref,
) {
  const context = React.useContext(PopoverContext)
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const [adjustedPosition, setAdjustedPosition] = React.useState<{ top: number; left: number } | null>(null)

  if (!context) {
    throw new Error('PopoverContent must be used within a Popover')
  }

  const { open, setOpen, triggerRect } = context

  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Close on click outside, escape, or scroll
  React.useEffect(() => {
    if (!open) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        contentRef.current &&
        !contentRef.current.contains(target) &&
        context.triggerRef.current &&
        !context.triggerRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    const handleScroll = () => {
      setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    document.addEventListener('scroll', handleScroll, true)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
      document.removeEventListener('scroll', handleScroll, true)
    }
  }, [open, setOpen, context.triggerRef])

  // Calculate position with collision detection
  React.useEffect(() => {
    if (!open || !triggerRect || !contentRef.current) {
      setAdjustedPosition(null)
      return
    }

    const content = contentRef.current
    const contentRect = content.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    let top: number
    let left: number

    // Calculate initial position based on side
    switch (side) {
      case 'top':
        top = triggerRect.top - contentRect.height - sideOffset
        break
      case 'bottom':
        top = triggerRect.bottom + sideOffset
        break
      case 'left':
        top = triggerRect.top + (triggerRect.height - contentRect.height) / 2
        break
      case 'right':
        top = triggerRect.top + (triggerRect.height - contentRect.height) / 2
        break
      default:
        top = triggerRect.bottom + sideOffset
    }

    // Calculate left position based on align
    switch (align) {
      case 'start':
        left = triggerRect.left
        break
      case 'end':
        left = triggerRect.right - contentRect.width
        break
      case 'center':
      default:
        left = triggerRect.left + (triggerRect.width - contentRect.width) / 2
    }

    // Apply collision detection
    if (left < collisionPadding) {
      left = collisionPadding
    } else if (left + contentRect.width > viewportWidth - collisionPadding) {
      left = viewportWidth - contentRect.width - collisionPadding
    }

    if (top < collisionPadding) {
      top = collisionPadding
    } else if (top + contentRect.height > viewportHeight - collisionPadding) {
      top = viewportHeight - contentRect.height - collisionPadding
    }

    setAdjustedPosition({ top, left })
  }, [open, triggerRect, side, align, sideOffset, collisionPadding])

  const mergedRef = (node: HTMLDivElement | null) => {
    contentRef.current = node
    if (typeof ref === 'function') {
      ref(node)
    } else if (ref) {
      ref.current = node
    }
  }

  if (!mounted || !open || !triggerRect) {
    return null
  }

  const content = (
    <div
      ref={mergedRef}
      role="dialog"
      style={{
        position: 'fixed',
        top: adjustedPosition?.top ?? 0,
        left: adjustedPosition?.left ?? 0,
        zIndex: 9999,
        pointerEvents: 'auto',
        visibility: adjustedPosition ? 'visible' : 'hidden',
        ...style,
      }}
      className={cn(
        'border border-border/60 bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md rounded-[var(--radius-md)]',
        'animate-in fade-in-0 zoom-in-95',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )

  return createPortal(content, document.body)
})
