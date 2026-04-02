"use client"

import { Toaster as SonnerToaster, type ToasterProps } from 'sonner'
import { useThemeStore } from '@/stores/themeStore'
import { useMediaQuery } from '@/hooks/useMediaQuery'

/** Viewport where bottom bar is visible (lg:hidden in BottomBar). Toasts на мобилках — сверху по центру. */
const BOTTOM_BAR_MEDIA = '(max-width: 1023px)'

/**
 * Sonner Toaster wired to app theme (themeStore). Uses only theme CSS variables;
 * richColors is false so no built-in green/red.
 * On mobile (bottom bar visible): top-center, чтобы не перекрывать нижнюю панель.
 * On desktop: bottom-right.
 */
function Toaster(props: Omit<ToasterProps, 'theme'>) {
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)
  const isMobileLayout = useMediaQuery(BOTTOM_BAR_MEDIA)

  return (
    <SonnerToaster
      theme={resolvedTheme as ToasterProps['theme']}
      richColors={false}
      position={isMobileLayout ? 'top-center' : 'bottom-right'}
      visibleToasts={5}
      toastOptions={{
        classNames: {
          toast:
            '!bg-background !text-foreground !border-border !shadow-lg !w-[calc(100vw-2rem)] md:!w-96 !rounded-[var(--radius-lg)] !p-4 !gap-3',
          description: '!text-muted-foreground !text-sm !mt-1',
          actionButton: '!bg-primary !text-primary-foreground !rounded-[var(--radius-sm)] !px-3 !py-1.5 !text-sm !font-medium !h-auto !border-0',
          cancelButton: '!bg-muted !text-muted-foreground !rounded-[var(--radius-sm)] !px-3 !py-1.5 !text-sm !font-medium !h-auto !border-0',
          closeButton: '!border-border !bg-background !text-foreground !rounded-[var(--radius-sm)] !h-6 !w-6 !p-0 !flex !items-center !justify-center',
          icon: '!shrink-0 !m-0',
        },
      }}
      offset={isMobileLayout ? 16 : 32}
      mobileOffset={isMobileLayout ? { top: 16 } : { bottom: 24 }}
      {...props}
    />
  )
}

export { Toaster }
