import { useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { logger } from '@/lib/logger'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * Listens for session-revoked Realtime broadcasts.
 * When the current session is revoked from another device,
 * automatically signs out locally and clears all auth state.
 */
export function useSessionGuard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { toast } = useToast()
  const { t } = useTranslation()
  const channelRef = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      // Cleanup if logged out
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
            // This specific session was revoked
            shouldSignOut = true
          } else if (data.scope === 'others' && data.kept !== currentSessionId) {
            // All other sessions were revoked and ours isn't the kept one
            shouldSignOut = true
          }

          if (shouldSignOut) {
            logger.debug('Session revoked remotely, signing out...')

            // Show toast before signing out
            toast({
              title: t('settings.sessions.sessionExpired'),
              variant: 'destructive',
              duration: 5000,
            })

            // Small delay so user can see the toast
            setTimeout(() => {
              // Sign out locally — clears sb-* from localStorage
              void supabase.auth.signOut({ scope: 'local' }).then(() => {
                // Clear app-level auth state
                useAuthStore.getState().setUser(null)
                // Redirect to auth page
                window.location.href = '/auth'
              })
            }, 1500)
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
  }, [isAuthenticated])
}
