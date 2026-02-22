import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { toast } from '@/components/ui/use-toast'
import { ToastAction } from '@/components/ui/toast'
import { useTranslation } from '@/hooks/useTranslation'

const isTauri = typeof window !== 'undefined' && !!(window as unknown as { __TAURI__?: unknown }).__TAURI__

/** Skip SW on workers.dev (registration fails with "The operation is insecure") and in non-secure contexts. */
const shouldRegisterSW =
  typeof window !== 'undefined' &&
  window.isSecureContext &&
  !window.location.hostname.endsWith('.workers.dev')

/**
 * Listens for Service Worker updates and shows a toast to reload.
 * No-op in Tauri; no-op on workers.dev / non-secure (avoids SW registration error).
 * Renders after mount to avoid React #421 (Suspense boundary update before hydration finished).
 */
export function ReloadPrompt() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  if (isTauri || !shouldRegisterSW || !mounted) return null
  return <ReloadPromptInner />
}

function ReloadPromptInner() {
  const { t } = useTranslation()

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      // Check for updates every 60 minutes
      if (registration) {
        setInterval(
          () => {
            void registration.update()
          },
          60 * 60 * 1000
        )
      }
    },
    onRegisterError(error) {
      console.error('SW registration error:', error)
    },
  })

  useEffect(() => {
    if (!needRefresh) return

    toast({
      title: t('pwa.updateAvailable'),
      description: t('pwa.updateDescription'),
      duration: Infinity,
      action: (
        <ToastAction altText={t('pwa.reload')} onClick={() => updateServiceWorker(true)}>
          {t('pwa.reload')}
        </ToastAction>
      ),
    })
  }, [needRefresh, t, updateServiceWorker])

  return null
}
