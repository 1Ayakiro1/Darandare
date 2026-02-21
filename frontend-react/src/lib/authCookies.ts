/**
 * Auth cookie helpers (no axios dependency).
 * Used by authStore for session detection and logout.
 */
import { logger } from './logger'

export function getTokenFromCookie(): string | null {
  const cookies = document.cookie.split(';')
  logger.debug('🍪 All cookies:', document.cookie)

  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=')
    logger.debug('🍪 Checking cookie:', name, value ? 'present' : 'empty')
    if (name === 'accessToken') {
      const token = decodeURIComponent(value)
      logger.debug(`🎫 Found ${name} cookie:`, token.substring(0, 20) + '...')
      return token
    }
  }

  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=')
    if (name === 'jwtToken') {
      const token = decodeURIComponent(value)
      logger.debug(`🎫 Found ${name} cookie:`, token.substring(0, 20) + '...')
      return token
    }
  }

  logger.debug('❌ No jwtToken or accessToken cookie found')
  return null
}

export function deleteTokenCookie() {
  if (typeof document === 'undefined') return
  document.cookie = 'accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax'
  document.cookie = 'jwtToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax'
}

/** No-op: previously aborted axios pending requests; API is Supabase now. */
export function cancelAllRequests(): void {}
