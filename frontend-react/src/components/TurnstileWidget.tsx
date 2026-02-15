import { forwardRef, useCallback } from 'react'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { useThemeStore } from '@/stores/themeStore'
import { logger } from '@/lib/logger'

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void
  onError?: () => void
  onExpire?: () => void
  className?: string
}

/**
 * Cloudflare Turnstile CAPTCHA widget (managed mode).
 * Invisible when it can verify automatically; shows a small challenge if suspicious.
 * Pass ref to call .reset() imperatively after each auth attempt.
 */
export const TurnstileWidget = forwardRef<TurnstileInstance, TurnstileWidgetProps>(
  ({ onSuccess, onError, onExpire, className }, ref) => {
    const resolvedTheme = useThemeStore((s) => s.resolvedTheme)

    const handleError = useCallback(() => {
      logger.warn('Turnstile verification failed')
      onError?.()
    }, [onError])

    const handleExpire = useCallback(() => {
      logger.debug('Turnstile token expired')
      onExpire?.()
    }, [onExpire])

    // Skip rendering if no site key (dev without key)
    if (!SITE_KEY) {
      logger.debug('Turnstile: no VITE_TURNSTILE_SITE_KEY, skipping widget')
      return null
    }

    return (
      <Turnstile
        ref={ref}
        siteKey={SITE_KEY}
        onSuccess={onSuccess}
        onError={handleError}
        onExpire={handleExpire}
        options={{
          theme: resolvedTheme === 'dark' ? 'dark' : 'light',
          size: 'flexible',
          appearance: 'interaction-only',
        }}
        className={className}
      />
    )
  }
)

TurnstileWidget.displayName = 'TurnstileWidget'
