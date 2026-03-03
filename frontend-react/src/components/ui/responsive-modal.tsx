import * as React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface ResponsiveModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

const ResponsiveModalRoot = ({ open, onOpenChange, children }: ResponsiveModalProps) => {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
        {children}
      </Drawer>
    )
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children}
    </Dialog>
  )
}

interface ResponsiveModalContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  className?: string
  hideCloseButton?: boolean
}

const ResponsiveModalContent = React.forwardRef<HTMLDivElement, ResponsiveModalContentProps>(
  ({ className, children, hideCloseButton, ...props }, ref) => {
    const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
    if (isMobile) {
      return (
        <Drawer.Content
          ref={ref}
          className={cn('max-h-modal-dynamic flex flex-col', className)}
          hideCloseButton={hideCloseButton}
          showHandle={true}
          {...(props as React.ComponentPropsWithoutRef<typeof Drawer.Content>)}
        >
          {children}
        </Drawer.Content>
      )
    }
    return (
      <DialogContent ref={ref} className={className} hideCloseButton={hideCloseButton} {...(props as React.ComponentPropsWithoutRef<typeof DialogContent>)}>
        {children}
      </DialogContent>
    )
  }
)
ResponsiveModalContent.displayName = 'ResponsiveModalContent'

const ResponsiveModalHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  if (isMobile) {
    return <div className={cn('flex flex-col space-y-2 text-center sm:text-left', className)} {...props} />
  }
  return <DialogHeader className={cn(className)} {...props} />
}

const ResponsiveModalFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  if (isMobile) {
    return <div className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)} {...props} />
  }
  return <DialogFooter className={cn(className)} {...props} />
}

const ResponsiveModalTitle = React.forwardRef<
  HTMLHeadingElement,
  React.ComponentPropsWithoutRef<typeof DialogTitle>
>((props, ref) => {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  if (isMobile) {
    return <Drawer.Title ref={ref} className={cn('text-lg font-semibold text-foreground', props.className)} {...props} />
  }
  return <DialogTitle ref={ref} {...props} />
})
ResponsiveModalTitle.displayName = 'ResponsiveModalTitle'

const ResponsiveModalDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<typeof DialogDescription>
>((props, ref) => {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  if (isMobile) {
    return <Drawer.Description ref={ref} className={cn('text-sm text-muted-foreground', props.className)} {...props} />
  }
  return <DialogDescription ref={ref} {...props} />
})
ResponsiveModalDescription.displayName = 'ResponsiveModalDescription'

export const ResponsiveModal = Object.assign(ResponsiveModalRoot, {
  Content: ResponsiveModalContent,
  Header: ResponsiveModalHeader,
  Footer: ResponsiveModalFooter,
  Title: ResponsiveModalTitle,
  Description: ResponsiveModalDescription,
})
