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
        if (waitTime > 0) {
          toast.warning(title, { id: 'rate-limit' })
        } else {
          toast.warning(title, { id: 'rate-limit' })
        }
        return true
      }
      return false
    },
    [t]
  )
}
