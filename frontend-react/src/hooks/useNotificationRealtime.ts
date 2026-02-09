import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { logger } from '@/lib/logger'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * Subscribes to Realtime INSERT events on the notifications table.
 * When a new notification arrives, invalidates the TanStack Query cache
 * so the unread count badge and notification list update instantly.
 *
 * Also sets up a 10-second polling interval as a reliable fallback
 * in case the WebSocket connection fails (e.g. on localhost).
 */
export function useNotificationRealtime() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      // Cleanup when logged out
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    const userId = String(user.id)
    let cancelled = false

    // ---- Polling fallback (10s) — reliable on all environments ----
    // Invalidates BOTH the unread count AND the full notification list
    intervalRef.current = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    }, 10_000)

    // ---- Realtime subscription — instant when WebSocket works ----
    async function subscribeRealtime() {
      try {
        // Wait for the Supabase auth session to be fully restored
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.access_token || cancelled) return

        // Explicitly pass the JWT to the Realtime connection
        supabase.realtime.setAuth(session.access_token)

        const channel = supabase
          .channel(`notifications:${userId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${userId}`,
            },
            (_payload) => {
              logger.debug('New notification received via Realtime')
              // Invalidate both the list and the unread count
              queryClient.invalidateQueries({ queryKey: ['notifications'] })
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              logger.debug('Notifications Realtime: subscribed successfully')
            } else if (status === 'CHANNEL_ERROR') {
              logger.warn('Notifications Realtime: channel error, relying on polling fallback')
            }
          })

        channelRef.current = channel
      } catch (error) {
        logger.warn('Notifications Realtime: failed to subscribe, relying on polling fallback', error)
      }
    }

    void subscribeRealtime()

    // Also refresh the Realtime token when auth state changes
    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token)
      }
    })

    return () => {
      cancelled = true
      authSub.unsubscribe()
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id])
}
