import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { logger } from '@/lib/logger'
import { queryKeys } from '@/lib/queryConstants'
import type { RealtimeChannel } from '@supabase/supabase-js'

const POLL_INTERVAL_MS = 30_000
const SAFETY_REFETCH_INTERVAL_MS = 90_000
const BACKOFF_BASE_MS = 1_000
const BACKOFF_MAX_MS = 30_000

function getBackoffDelay(attempt: number): number {
  const delay = Math.min(BACKOFF_BASE_MS * 2 ** attempt, BACKOFF_MAX_MS)
  return delay
}

/**
 * Subscribes to Realtime INSERT and UPDATE on the notifications table.
 * - INSERT: new notification → invalidate list and unread count.
 * - UPDATE: e.g. mark-as-read on another device → invalidate so UI syncs.
 *
 * Polling: runs only when tab is hidden or Realtime is in error state,
 * at POLL_INTERVAL_MS, to avoid unnecessary requests when WebSocket is healthy.
 *
 * On subscribe failure or CHANNEL_ERROR, retries with exponential backoff (1s, 2s, 4s…, max 30s).
 */
export function useNotificationRealtime() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const safetyRefetchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const realtimeOkRef = useRef(false)
  const retryCountRef = useRef(0)
  /** When true, CLOSED is from our unsubscribe (cleanup); log as debug, not warn. */
  const unsubscribingRef = useRef(false)

  // Realtime and DB use UUID; User.id is numeric (legacy), User.uuid is the actual UUID.
  const userUuid = user?.uuid ?? (typeof user?.id === 'string' ? user.id : null)

  useEffect(() => {
    if (!isAuthenticated || !userUuid) {
      const ch = channelRef.current
      if (ch) {
        unsubscribingRef.current = true
        channelRef.current = null
        supabase.removeChannel(ch).catch(() => {})
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      if (safetyRefetchIntervalRef.current) {
        clearInterval(safetyRefetchIntervalRef.current)
        safetyRefetchIntervalRef.current = null
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current)
        retryTimeoutRef.current = null
      }
      realtimeOkRef.current = false
      retryCountRef.current = 0
      return
    }

    unsubscribingRef.current = false
    const userId = userUuid
    let cancelled = false

    function invalidate() {
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationsPrefix() })
      queryClient.invalidateQueries({ queryKey: ['notifications', 'recent'] })
    }

    function startPollingWhenNeeded() {
      if (intervalRef.current) return
      intervalRef.current = setInterval(() => {
        const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
        if (hidden || !realtimeOkRef.current) {
          invalidate()
        }
      }, POLL_INTERVAL_MS)
    }

    function stopPolling() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    function startSafetyRefetch() {
      if (safetyRefetchIntervalRef.current) return
      if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
      if (!realtimeOkRef.current) return
      safetyRefetchIntervalRef.current = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible' && realtimeOkRef.current) {
          invalidate()
        }
      }, SAFETY_REFETCH_INTERVAL_MS)
    }

    function stopSafetyRefetch() {
      if (safetyRefetchIntervalRef.current) {
        clearInterval(safetyRefetchIntervalRef.current)
        safetyRefetchIntervalRef.current = null
      }
    }

    async function subscribeRealtime() {
      if (channelRef.current || cancelled) return
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!session?.access_token || cancelled) return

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
            () => {
              logger.debug('Notifications Realtime: INSERT')
              invalidate()
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${userId}`,
            },
            () => {
              logger.debug('Notifications Realtime: UPDATE')
              invalidate()
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              realtimeOkRef.current = true
              retryCountRef.current = 0
              logger.debug('Notifications Realtime: subscribed')
              if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
                startSafetyRefetch()
              }
            } else {
              // CHANNEL_ERROR, CLOSED, TIMED_OUT: treat as error, enable polling and retry (unless we requested close)
              realtimeOkRef.current = false
              stopSafetyRefetch()
              if (status === 'CHANNEL_ERROR') logger.warn('Notifications Realtime: channel error')
              else if (status === 'CLOSED') {
                if (unsubscribingRef.current) logger.debug('Notifications Realtime: channel closed (unsubscribe)')
                else logger.warn('Notifications Realtime: channel closed')
              } else if (status === 'TIMED_OUT') logger.warn('Notifications Realtime: timed out')
              startPollingWhenNeeded()
              scheduleRetry()
            }
          })

        channelRef.current = channel
      } catch (error) {
        logger.warn('Notifications Realtime: failed to subscribe', error)
        realtimeOkRef.current = false
        startPollingWhenNeeded()
        scheduleRetry()
      }
    }

    function scheduleRetry() {
      if (cancelled || retryTimeoutRef.current) return
      const delay = getBackoffDelay(retryCountRef.current)
      retryCountRef.current += 1
      retryTimeoutRef.current = setTimeout(() => {
        retryTimeoutRef.current = null
        if (cancelled) return
        channelRef.current = null
        void subscribeRealtime()
      }, delay)
    }

    realtimeOkRef.current = false
    void subscribeRealtime()

    const onVisibilityChange = () => {
      if (typeof document === 'undefined') return
      if (document.visibilityState === 'visible') {
        if (realtimeOkRef.current) {
          stopPolling()
          startSafetyRefetch()
        }
      } else {
        stopSafetyRefetch()
        startPollingWhenNeeded()
      }
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange)
    }

    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Keep Realtime JWT in sync (covers SIGNED_IN, TOKEN_REFRESHED, etc.) so the connection is not dropped when the access token expires.
      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token)
      }
    })

    return () => {
      cancelled = true
      authSub.unsubscribe()
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange)
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current)
        retryTimeoutRef.current = null
      }
      stopSafetyRefetch()
      const ch = channelRef.current
      if (ch) {
        unsubscribingRef.current = true
        channelRef.current = null
        // removeChannel can reject if WebSocket closed before connection established (e.g. HMR unmount)
        supabase.removeChannel(ch).catch(() => {})
      }
      realtimeOkRef.current = false
      stopPolling()
    }
  }, [isAuthenticated, userUuid, queryClient])
}
