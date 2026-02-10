import * as React from 'react'
import * as SheetPrimitive from '@radix-ui/react-dialog'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { Drawer as VaulDrawer } from 'vaul'
import { X } from 'lucide-react'

import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/*  Context: passes open/onOpenChange from Sheet root to SheetContent  */
/* ------------------------------------------------------------------ */
const SheetStateContext = React.createContext<{
  open?: boolean
  onOpenChange?: (open: boolean) => void
}>({})

/* ------------------------------------------------------------------ */
/*  Sheet root – wraps Radix Dialog and provides state context         */
/*  Handles both controlled (open/onOpenChange props) and uncontrolled */
/*  (SheetTrigger) modes so VaulDrawer always receives valid state.    */
/* ------------------------------------------------------------------ */
interface SheetRootProps extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Root> {
  children: React.ReactNode
}

const Sheet = ({
  children,
  open: controlledOpen,
  defaultOpen,
  onOpenChange: controlledOnOpenChange,
  ...props
}: SheetRootProps) => {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen ?? false)

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen

  const onOpenChange = React.useCallback(
    (value: boolean) => {
      if (!isControlled) setInternalOpen(value)
      controlledOnOpenChange?.(value)
    },
    [isControlled, controlledOnOpenChange]
  )

  return (
    <SheetStateContext.Provider value={{ open, onOpenChange }}>
      <SheetPrimitive.Root open={open} onOpenChange={onOpenChange} {...props}>
        {children}
      </SheetPrimitive.Root>
    </SheetStateContext.Provider>
  )
}

const SheetTrigger = SheetPrimitive.Trigger

const SheetClose = SheetPrimitive.Close

const SheetPortal = SheetPrimitive.Portal

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-[110] bg-background/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:fade-in',
      className
    )}
    {...props}
  />
))
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName

const sheetVariants = {
  top: 'inset-x-0 top-0 border-b data-[state=open]:slide-in-from-top data-[state=closed]:slide-out-to-top',
  bottom:
    'inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[var(--radius-lg)] border-t data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom pb-[env(safe-area-inset-bottom)]',
  left: 'inset-y-0 left-0 h-full w-[min(100vw,400px)] border-r data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left',
  right:
    'inset-y-0 right-0 h-full w-[min(100vw,400px)] border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right',
} as const

type SheetSide = keyof typeof sheetVariants

/* ------------------------------------------------------------------ */
/*  Bottom Vaul Drawer – used when side="bottom" for swipe-to-dismiss */
/* ------------------------------------------------------------------ */
const BottomDrawerContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { hideCloseButton?: boolean }
>(({ className, children, hideCloseButton, ...props }, ref) => {
  const { open, onOpenChange } = React.useContext(SheetStateContext)

  return (
    <VaulDrawer.Root open={open} onOpenChange={onOpenChange} direction="bottom" dismissible>
      <VaulDrawer.Portal>
        <VaulDrawer.Overlay className="fixed inset-0 z-[110] bg-background/80 backdrop-blur-sm" />
        <VaulDrawer.Content
          ref={ref}
          className={cn(
            'fixed inset-x-0 bottom-0 z-[110] flex flex-col bg-background shadow-xl border-t border-border/50',
            'max-h-[92dvh] rounded-t-[var(--radius-lg)] pb-[env(safe-area-inset-bottom)]',
            className
          )}
          {...props}
        >
          {/* Fallback hidden title for a11y */}
          <VisuallyHidden asChild>
            <VaulDrawer.Title>Drawer</VaulDrawer.Title>
          </VisuallyHidden>
          {/* Swipe handle */}
          <div className="sticky top-0 z-10 flex w-full items-center justify-center h-6 shrink-0 cursor-grab active:cursor-grabbing" aria-hidden>
            <div className="h-1 w-8 rounded-full bg-muted-foreground/20" />
          </div>
          {children}
          {!hideCloseButton && (
            <VaulDrawer.Close className="absolute right-4 top-4 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-[var(--radius-xs)]">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </VaulDrawer.Close>
          )}
        </VaulDrawer.Content>
      </VaulDrawer.Portal>
    </VaulDrawer.Root>
  )
})
BottomDrawerContent.displayName = 'BottomDrawerContent'

/* ------------------------------------------------------------------ */
/*  SheetContent – auto-selects Vaul for bottom, Radix for others      */
/* ------------------------------------------------------------------ */
const SheetContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content> & {
    side?: SheetSide
    hideCloseButton?: boolean
  }
>(({ side = 'right', className, children, hideCloseButton, ...props }, ref) => {
  // Bottom sheets use Vaul Drawer for native swipe-to-dismiss
  if (side === 'bottom') {
    return (
      <BottomDrawerContent
        ref={ref}
        className={className}
        hideCloseButton={hideCloseButton}
        {...(props as React.HTMLAttributes<HTMLDivElement>)}
      >
        {children}
      </BottomDrawerContent>
    )
  }

  // Non-bottom sheets use Radix Dialog
  return (
    <SheetPortal>
      <SheetOverlay className="!filter-none" />
      <SheetPrimitive.Content
        ref={ref}
        aria-describedby={props['aria-describedby'] ?? undefined}
        className={cn(
          'fixed z-[110] flex flex-col bg-background shadow-xl transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out !filter-none border-border/50',
          sheetVariants[side],
          className
        )}
        style={{
          filter: 'none',
          isolation: 'isolate',
          ...props.style,
        }}
        {...props}
      >
        {/* Fallback hidden title for a11y — consumers can override with their own SheetTitle */}
        <VisuallyHidden asChild>
          <SheetPrimitive.Title>Sheet</SheetPrimitive.Title>
        </VisuallyHidden>
        {children}
        {!hideCloseButton && (
          <SheetPrimitive.Close
            className="absolute right-4 top-4 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none rounded-[var(--radius-xs)]"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
})
SheetContent.displayName = SheetPrimitive.Content.displayName

const SheetHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex flex-col space-y-2 text-center sm:text-left', className)}
    {...props}
  />
)
SheetHeader.displayName = 'SheetHeader'

const SheetFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)} {...props} />
)
SheetFooter.displayName = 'SheetFooter'

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn('text-lg font-semibold text-foreground', className)}
    {...props}
  />
))
SheetTitle.displayName = SheetPrimitive.Title.displayName

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
))
SheetDescription.displayName = SheetPrimitive.Description.displayName

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
