"use client"

import { Toaster as SonnerToaster, type ToasterProps } from 'sonner'
import { useThemeStore } from '@/stores/themeStore'

/**
 * Sonner Toaster wired to app theme (themeStore). Uses only theme CSS variables;
 * richColors is false so no built-in green/red. Mobile offset accounts for bottom bar.
 */
function Toaster(props: Omit<ToasterProps, 'theme'>) {
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)

  return (
    <SonnerToaster
      theme={resolvedTheme as ToasterProps['theme']}
      richColors={false}
      position="bottom-right"
      visibleToasts={5}
      toastOptions={{
        classNames: {
          toast:
            '!bg-background !text-foreground !border-border !shadow-lg',
          description: '!text-muted-foreground',
          actionButton: '!bg-primary !text-primary-foreground',
          cancelButton: '!bg-muted !text-muted-foreground',
          closeButton: '!border-border !bg-background !text-foreground',
        },
      }}
      offset={32}
      mobileOffset={{ bottom: 24 }}
      {...props}
    />
  )
}

export { Toaster }
