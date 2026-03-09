import { useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { logger } from '@/lib/logger'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * Session guard: instant sign-out when the current session is revoked elsewhere.
 *
 * Subscribes to Realtime broadcast channel for this user; when another tab/device
 * or admin revokes this session (or user is banned), receives `session-revoked`
 * and forces local sign-out.
 *
 * Does NOT call refreshSession() on tab focus or on an interval. Supabase client
 * already handles token refresh (autoRefreshToken, only on visible tab); manual
 * refresh on visibility caused duplicate refresh and false logouts in multi-tab.
 * See docs/AUTH_SESSION_RESEARCH.md.
 */
export function useSessionGuard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { t } = useTranslation()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const signingOutRef = useRef(false)

  const forceSignOut = useCallback(
    (reason: string, isBanned = false) => {
      if (signingOutRef.current) return
      signingOutRef.current = true

      logger.debug(`Session guard: forcing sign-out — ${reason}`)

      if (!isBanned) {
        toast.error(t('settings.sessions.sessionExpired'), { duration: 5000 })
      }

      setTimeout(() => {
        void supabase.auth.signOut({ scope: 'local' }).then(() => {
          useAuthStore.getState().setUser(null)
          window.location.href = isBanned ? '/banned' : '/auth'
        })
      }, isBanned ? 300 : 1500)
    },
    [t]
  )

  // ---- Realtime broadcast (explicit revocation / ban) ----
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
