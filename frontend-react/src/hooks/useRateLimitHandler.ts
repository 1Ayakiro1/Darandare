import { useCallback } from 'react'
import { toast } from 'sonner'
import { RateLimitError } from '@/lib/errors'
import { useTranslation } from '@/hooks/useTranslation'

/**
 * Returns a handler that shows a rate-limit toast when error is RateLimitError.
 *
 * Convention for mutation onError:
 * 1. Call handleRateLimitError(error) first; if it returns true, return (rate-limit toast already shown).
 * 2. If it returns false, show a generic or specific toast, e.g. toast.error(getErrorMessage(error, t) || t('common.error')).
 * 3. Log if needed.
 */
export function useRateLimitHandler(): (error: unknown) => boolean {
  const { t } = useTranslation()

  return useCallback(
    (error: unknown): boolean => {
      if (error instanceof RateLimitError) {
        const waitTime = error.waitTime
        const title = t('common.rateLimitExceeded') || 'Слишком много запросов'
        const description =
          waitTime > 0
            ? waitTime === 1
              ? t('common.waitOneSecond')
              : t('common.waitSeconds', { seconds: waitTime })
            : undefined
        toast.warning(title, { id: 'rate-limit', ...(description && { description }) })
        return true
      }
      return false
    },
    [t]
  )
}
