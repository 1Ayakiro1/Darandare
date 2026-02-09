import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { toast } from '@/components/ui/use-toast'
import { ToastAction } from '@/components/ui/toast'
import { useTranslation } from '@/hooks/useTranslation'

/**
 * Listens for Service Worker updates and shows a toast
 * prompting the user to reload for the latest version.
 */
export function ReloadPrompt() {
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
