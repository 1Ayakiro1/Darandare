import { useCallback } from 'react'
import { RateLimitError } from '@/lib/errors'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'

/**
 * Returns a handler that shows a rate-limit toast when error is RateLimitError.
 *
 * Convention for mutation onError:
 * 1. Call handleRateLimitError(error) first; if it returns true, return (rate-limit toast already shown).
 * 2. If it returns false, show a generic or specific toast using getErrorMessage(error, t) for the description.
 * 3. Log if needed.
 *
 * Example:
 *   onError: (error) => {
 *     if (handleRateLimitError(error)) return
 *     toast({ title: t('common.error'), description: getErrorMessage(error, t), variant: 'destructive' })
 *   }
 */
export function useRateLimitHandler(): (error: unknown) => boolean {
  const { toast } = useToast()
  const { t } = useTranslation()

  return useCallback(
    (error: unknown): boolean => {
      if (error instanceof RateLimitError) {
        const waitTime = error.waitTime
        if (waitTime > 0) {
          toast({
            title: t('common.rateLimitExceeded') || 'Слишком много запросов',
            description:
              waitTime === 1
                ? t('common.waitOneSecond') || 'Подождите 1 секунду перед следующим действием'
                : t('common.waitSeconds', { seconds: waitTime }) ||
                  `Подождите ${waitTime} секунд перед следующим действием`,
            variant: 'destructive',
            dedupeKey: 'rate-limit',
          })
        } else {
          toast({
            title: t('common.rateLimitExceeded') || 'Слишком много запросов',
            description:
              t('common.waitAMoment') ||
              'Вы слишком часто отправляете запросы. Подождите немного.',
            variant: 'destructive',
            dedupeKey: 'rate-limit',
          })
        }
        return true
      }
      return false
    },
    [toast, t]
  )
}
