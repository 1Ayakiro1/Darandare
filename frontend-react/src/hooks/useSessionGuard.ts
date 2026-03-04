import { useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { logger } from '@/lib/logger'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * Guards the current session in two ways:
 *
 * 1. **Realtime broadcast** — instant sign-out when another device
 *    revokes this session while the tab is open (WebSocket must be connected).
 *
 * 2. **Proactive session validation** — on app load and every time the tab
 *    regains focus, calls `refreshSession()`. If the session was revoked
 *    while the device was offline, the refresh token no longer exists
 *    (CASCADE-deleted with the session), so this call fails and we
 *    force a local sign-out. This closes the gap where the JWT is still
 *    cryptographically valid but the session no longer exists on the server.
 */
export function useSessionGuard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { t } = useTranslation()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const signingOutRef = useRef(false)

  /**
   * Force local sign-out: clear Supabase auth, app state, redirect.
   * Uses a ref guard to prevent multiple concurrent sign-outs.
   * @param reason - Human-readable debug reason
   * @param isBanned - If true, redirect to /banned instead of /auth
   */
  const forceSignOut = useCallback(
    (reason: string, isBanned = false) => {
      if (signingOutRef.current) return
      signingOutRef.current = true

      logger.debug(`Session guard: forcing sign-out — ${reason}`)

      if (!isBanned) {
        toast.error(t('settings.sessions.sessionExpired'), { duration: 5000 })
      }

      // Small delay so user can see the toast
      setTimeout(() => {
        void supabase.auth.signOut({ scope: 'local' }).then(() => {
          useAuthStore.getState().setUser(null)
          window.location.href = isBanned ? '/banned' : '/auth'
        })
      }, isBanned ? 300 : 1500)
    },
    [t]
  )

  // ---- Proactive session validation (covers offline revocation) ----
  useEffect(() => {
    if (!isAuthenticated) return

    let retryCount = 0
    let visibilityTimeout: ReturnType<typeof setTimeout> | null = null
    let healthCheckInterval: ReturnType<typeof setInterval> | null = null

    /**
     * Check if an error is an auth-related error (session revoked / invalid token)
     * vs a transient network error.
     */
    function isAuthError(error: { message?: string; status?: number } | null): boolean {
      if (!error) return false
      const msg = (error.message || '').toLowerCase()
      // Auth-specific error indicators
      if (msg.includes('invalid refresh token')) return true
      if (msg.includes('refresh_token_not_found')) return true
      if (msg.includes('session_not_found')) return true
      if (msg.includes('invalid claim')) return true
      if (msg.includes('token expired')) return true
      if (msg.includes('user not found')) return true
      if (msg.includes('user banned')) return true
      if (error.status === 401 || error.status === 403) return true
      return false
    }

    /**
     * Try to refresh the session with retry logic.
     * Only sign out on confirmed auth errors, not network transients.
     */
    async function validateSession() {
      try {
        const { data, error } = await supabase.auth.refreshSession()

        if (error) {
          if (isAuthError(error)) {
            logger.debug('Session guard: auth error', error.message)
            forceSignOut('refresh token invalid (session revoked)')
            return
          }

          // Network/transient error — retry once after 2s
          if (retryCount < 1) {
            retryCount++
            logger.debug(`Session guard: transient error, retrying (${retryCount})`, error.message)
            await new Promise((r) => setTimeout(r, 2000))
            return validateSession()
          }

          // Still failing after retry (e.g. network) — don't sign out; log at debug to avoid console noise
          logger.debug('Session guard: refresh failed after retry, but not an auth error — staying signed in')
          retryCount = 0
          return
        }

        // Success — reset retry counter
        retryCount = 0

        if (!data.session) {
          logger.debug('Session guard: refreshSession returned no session')
          forceSignOut('no session after refresh')
          return
        }
      } catch (err) {
        logger.warn('Session guard: validateSession network error', err)
        // Network error — don't sign out, just log
      }
    }

    // Validate on mount (app load / hot-reload)
    void validateSession()

    // Validate when the tab regains focus (debounced to prevent rapid-fire)
    function onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        // Debounce: wait 500ms before validating to avoid rapid-fire calls
        if (visibilityTimeout) clearTimeout(visibilityTimeout)
        visibilityTimeout = setTimeout(() => {
          void validateSession()
        }, 500)
      }
    }

    // Periodic health check — every 5 minutes, silently validate
    healthCheckInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void validateSession()
      }
    }, 5 * 60 * 1000)

    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (visibilityTimeout) clearTimeout(visibilityTimeout)
      if (healthCheckInterval) clearInterval(healthCheckInterval)
    }
  }, [isAuthenticated, forceSignOut])

  // ---- Realtime broadcast (covers online revocation) ----
  useEffect(() => {
    if (!isAuthenticated) {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
      return
    }

    let cancelled = false

    async function subscribe() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session || cancelled) return

        // Decode JWT payload (unsigned) to get session_id and user_id (sub) for Realtime channel
        let currentSessionId: string
        let userId: string
        try {
          const parts = session.access_token.split('.')
          if (parts.length !== 3) throw new Error('Invalid JWT structure')
          const payload = JSON.parse(atob(parts[1])) as { session_id?: string; sub?: string }
          currentSessionId = payload.session_id ?? ''
          userId = payload.sub ?? ''
        } catch (e) {
          logger.warn('Session guard: failed to decode JWT payload', e)
          return
        }
        if (!currentSessionId || !userId) return

        // Subscribe to broadcast channel scoped to this user
        const channel = supabase.channel(`session-guard:${userId}`, {
          config: { broadcast: { self: false } },
        })

        channel.on('broadcast', { event: 'session-revoked' }, (message) => {
          const data = message.payload as {
            session_ids?: string[]
            scope?: string
            kept?: string
            reason?: string
          }

          let shouldSignOut = false
          const isBanned = data.reason === 'banned' || data.scope === 'all'

          if (data.scope === 'all') {
            // Admin banned this user — terminate all sessions
            shouldSignOut = true
          } else if (data.session_ids?.includes(currentSessionId)) {
            shouldSignOut = true
          } else if (data.scope === 'others' && data.kept !== currentSessionId) {
            shouldSignOut = true
          }

          if (shouldSignOut) {
            forceSignOut('session revoked via Realtime broadcast', isBanned)
          }
        })

        channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            logger.debug('Session guard: subscribed to Realtime channel')
          }
        })

        channelRef.current = channel
      } catch (error) {
        logger.warn('Session guard: failed to subscribe', error)
      }
    }

    void subscribe()

    return () => {
      cancelled = true
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, forceSignOut])
}
