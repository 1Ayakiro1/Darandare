/**
 * Extract a user-facing error message from an unknown error.
 * Use in mutation onError after handleRateLimitError (when it returns false) for toast description.
 */

type TFunction = (key: string, opts?: Record<string, string | number>) => string

export function getErrorMessage(error: unknown, t: TFunction): string {
  if (error == null) return t('common.error') || 'Error'
  if (typeof error !== 'object') return String(error)
  const e = error as {
    response?: { data?: { error?: { message?: string } }; status?: number }
    message?: string
  }
  const fromResponse = e.response?.data?.error?.message
  if (typeof fromResponse === 'string' && fromResponse.trim()) return fromResponse.trim()
  if (typeof e.message === 'string' && e.message.trim()) return e.message.trim()
  return t('common.error') || 'Error'
}
