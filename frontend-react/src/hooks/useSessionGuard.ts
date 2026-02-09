import { useEffect, useRef, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/components/ui/use-toast'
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
  const { toast } = useToast()
  const { t } = useTranslation()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const signingOutRef = useRef(false)

  /**
   * Force local sign-out: clear Supabase auth, app state, redirect.
   * Uses a ref guard to prevent multiple concurrent sign-outs.
   */
  const forceSignOut = useCallback(
    (reason: string) => {
      if (signingOutRef.current) return
      signingOutRef.current = true

      logger.debug(`Session guard: forcing sign-out — ${reason}`)

      toast({
        title: t('settings.sessions.sessionExpired'),
        variant: 'destructive',
        duration: 5000,
      })

      // Small delay so user can see the toast
      setTimeout(() => {
        void supabase.auth.signOut({ scope: 'local' }).then(() => {
          useAuthStore.getState().setUser(null)
          window.location.href = '/auth'
        })
      }, 1500)
    },
    [toast, t]
  )

  // ---- Proactive session validation (covers offline revocation) ----
  useEffect(() => {
    if (!isAuthenticated) return

    /**
     * Try to refresh the session. If the session was revoked while
     * this device was offline, the refresh token has been CASCADE-deleted
     * and this call will fail → force sign-out.
     */
    async function validateSession() {
      try {
        const { data, error } = await supabase.auth.refreshSession()

        if (error) {
          logger.debug('Session guard: refreshSession failed', error.message)
          forceSignOut('refresh token invalid (session revoked)')
          return
        }

        if (!data.session) {
          logger.debug('Session guard: refreshSession returned no session')
          forceSignOut('no session after refresh')
          return
        }

        // Session is valid — also update user data in the auth store
        // so avatar/name changes are picked up when the tab regains focus
        const user = data.session.user
        if (user) {
          // Fetch the full profile (getCurrentUser) is overkill here;
          // the auth store's `setUser` expects a User object from profiles.
          // We only need to make sure the store stays non-null.
          // If someone needs the full profile refresh, that happens via
          // the queries themselves.
        }
      } catch (err) {
        logger.warn('Session guard: validateSession error', err)
        // Network error — don't sign out, just log. The user might be
        // temporarily offline but the session could still be valid.
      }
    }

    // Validate on mount (app load / hot-reload)
    void validateSession()

    // Validate when the tab regains focus
    function onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        void validateSession()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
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

        // Decode JWT to get session_id and user_id (sub)
        const payload = JSON.parse(atob(session.access_token.split('.')[1]))
        const currentSessionId: string = payload.session_id
        const userId: string = payload.sub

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
          }

          let shouldSignOut = false

          if (data.session_ids?.includes(currentSessionId)) {
            shouldSignOut = true
          } else if (data.scope === 'others' && data.kept !== currentSessionId) {
            shouldSignOut = true
          }

          if (shouldSignOut) {
            forceSignOut('session revoked via Realtime broadcast')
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
