/**
 * Vaul-based Drawer with swipe-to-dismiss for bottom sheets.
 * Use this for mobile-first bottom sheets with native gesture support.
 */
import * as React from 'react'
import { Drawer as VaulDrawer } from 'vaul'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DrawerProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
  direction?: 'top' | 'bottom' | 'left' | 'right'
  dismissible?: boolean
}

const DrawerRoot = ({ open, onOpenChange, children, direction = 'bottom', dismissible = true }: DrawerProps) => (
  <VaulDrawer.Root
    open={open}
    onOpenChange={onOpenChange}
    direction={direction}
    dismissible={dismissible}
  >
    {children}
  </VaulDrawer.Root>
)

const DrawerTrigger = VaulDrawer.Trigger

const DrawerPortal = VaulDrawer.Portal

const DrawerOverlay = React.forwardRef<
  React.ElementRef<typeof VaulDrawer.Overlay>,
  React.ComponentPropsWithoutRef<typeof VaulDrawer.Overlay>
>(({ className, ...props }, ref) => (
  <VaulDrawer.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-[110] bg-background/80 backdrop-blur-sm',
      className
    )}
    {...props}
  />
))
DrawerOverlay.displayName = 'DrawerOverlay'

const DrawerContent = React.forwardRef<
  React.ElementRef<typeof VaulDrawer.Content>,
  React.ComponentPropsWithoutRef<typeof VaulDrawer.Content> & {
    hideCloseButton?: boolean
    showHandle?: boolean
  }
>(({ className, children, hideCloseButton, showHandle = true, ...props }, ref) => (
  <DrawerPortal>
    <DrawerOverlay />
    <VaulDrawer.Content
      ref={ref}
      className={cn(
        'fixed inset-x-0 bottom-0 z-[110] flex flex-col bg-background border-t border-border/50 rounded-t-[var(--radius-lg)] max-h-modal-dynamic',
        'pb-[env(safe-area-inset-bottom)]',
        className
      )}
      {...props}
    >
      {showHandle && (
        <div className="sticky top-0 z-10 flex w-full items-center justify-center h-6 shrink-0 cursor-grab active:cursor-grabbing" aria-hidden>
          <div className="h-1 w-8 rounded-full bg-muted-foreground/20" />
        </div>
      )}
      {children}
      {!hideCloseButton && (
        <VaulDrawer.Close
          className="absolute right-4 top-4 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-[var(--radius-xs)]"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </VaulDrawer.Close>
      )}
    </VaulDrawer.Content>
  </DrawerPortal>
))
DrawerContent.displayName = 'DrawerContent'

const DrawerClose = VaulDrawer.Close

const DrawerTitle = VaulDrawer.Title
const DrawerDescription = VaulDrawer.Description

export const Drawer = Object.assign(DrawerRoot, {
  Trigger: DrawerTrigger,
  Portal: DrawerPortal,
  Overlay: DrawerOverlay,
  Content: DrawerContent,
  Close: DrawerClose,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Handle: VaulDrawer.Handle,
})
