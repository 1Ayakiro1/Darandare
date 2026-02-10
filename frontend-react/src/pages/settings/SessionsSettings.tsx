import { useCallback } from 'react'
import {
  ArrowDown,
  Laptop,
  Loader2,
  LogOut,
  Monitor,
  RefreshCw,
  Shield,
  Smartphone,
  Tablet,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { usePullToRefresh, PULL_THRESHOLD } from '@/hooks/usePullToRefresh'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import { fetchSessions, revokeSession, revokeOtherSessions } from '@/api/sessions'
import type { SessionInfo } from '@/api/sessions'

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatRelativeTime(
  isoDate: string | null,
  t: (key: string, params?: Record<string, string | number>) => string
): string {
  if (!isoDate) return t('settings.sessions.activeNow')

  const now = Date.now()
  const then = new Date(isoDate).getTime()
  const diffMs = now - then

  if (diffMs < 0 || diffMs < 60_000) return t('settings.sessions.justNow')

  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 60) return t('settings.sessions.minutesAgo', { minutes })

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('settings.sessions.hoursAgo', { hours })

  const days = Math.floor(hours / 24)
  if (days === 1) return t('settings.sessions.yesterday')
  if (days < 30) return t('settings.sessions.daysAgo', { days })

  return new Date(isoDate).toLocaleDateString()
}

function PlatformIcon({ platform }: { platform: SessionInfo['platform'] }) {
  if (platform === 'mobile') return <Smartphone className="h-4 w-4 text-muted-foreground shrink-0" />
  if (platform === 'tablet') return <Tablet className="h-4 w-4 text-muted-foreground shrink-0" />
  return <Laptop className="h-4 w-4 text-muted-foreground shrink-0" />
}

/* ------------------------------------------------------------------ */
/*  Skeleton loader                                                    */
/* ------------------------------------------------------------------ */
function SessionSkeleton() {
  return (
    <div className="rounded-[var(--radius-md)] border border-border/60 divide-y divide-border/40 overflow-hidden">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-3">
          <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)] shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-24" />
              {i === 1 && <Skeleton className="h-4 w-14 rounded-full" />}
            </div>
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */
export function SessionsSettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  /** Broadcast a session-revoked event via Realtime so other devices sign out. */
  const broadcastRevocation = useCallback(
    async (payload: { session_ids?: string[]; scope?: string; kept?: string }) => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!session) return

        const jwt = JSON.parse(atob(session.access_token.split('.')[1]))
        const userId: string = jwt.sub

        const channel = supabase.channel(`session-guard:${userId}`)
        await channel.subscribe()
        await channel.send({
          type: 'broadcast',
          event: 'session-revoked',
          payload,
        })
        // Small delay to let the message propagate, then clean up
        setTimeout(() => supabase.removeChannel(channel), 2000)
      } catch (error) {
        logger.warn('Failed to broadcast session revocation:', error)
      }
    },
    []
  )

  const {
    data: sessions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['sessions'],
    queryFn: fetchSessions,
    staleTime: 5_000, // 5 seconds — keeps list fresh
    gcTime: 60_000,
    refetchOnMount: 'always', // always refetch when page loads
    refetchOnWindowFocus: 'always', // always refetch when tab regains focus
    refetchInterval: 30_000, // light polling every 30s so new sessions appear
    enabled: isAuthenticated,
  })

  const revokeMutation = useMutation({
    mutationFn: revokeSession,
    retry: 1,
    onMutate: async (sessionId) => {
      // Cancel any outgoing refetches so they don't overwrite optimistic update
      await queryClient.cancelQueries({ queryKey: ['sessions'] })

      // Snapshot previous value for rollback
      const previousSessions = queryClient.getQueryData<SessionInfo[]>(['sessions'])

      // Optimistically remove the session from the list
      if (previousSessions) {
        queryClient.setQueryData<SessionInfo[]>(
          ['sessions'],
          previousSessions.filter((s) => s.id !== sessionId)
        )
      }

      return { previousSessions }
    },
    onSuccess: (_data, sessionId) => {
      // Refetch to get the authoritative list from the server
      queryClient.invalidateQueries({ queryKey: ['sessions'] })
      toast({
        title: t('settings.sessions.sessionRevoked'),
        description: t('settings.sessions.sessionRevokedDescription'),
      })
      // Broadcast so the revoked device signs out immediately
      void broadcastRevocation({ session_ids: [sessionId] })
    },
    onError: (_error, _sessionId, context) => {
      // Rollback optimistic update
      if (context?.previousSessions) {
        queryClient.setQueryData(['sessions'], context.previousSessions)
      }
      toast({
        title: t('settings.sessions.revokeError'),
        variant: 'destructive',
      })
    },
  })

  const revokeOthersMutation = useMutation({
    mutationFn: revokeOtherSessions,
    retry: 1,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['sessions'] })
      const previousSessions = queryClient.getQueryData<SessionInfo[]>(['sessions'])

      // Optimistically keep only the current session
      if (previousSessions) {
        queryClient.setQueryData<SessionInfo[]>(
          ['sessions'],
          previousSessions.filter((s) => s.is_current)
        )
      }

      return { previousSessions }
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] })
      toast({
        title: t('settings.sessions.otherSessionsSignedOut'),
        description: t('settings.sessions.otherSessionsSignedOutDescription'),
      })
      // Broadcast so all other devices sign out immediately
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (session) {
          const jwt = JSON.parse(atob(session.access_token.split('.')[1]))
          void broadcastRevocation({ scope: 'others', kept: jwt.session_id })
        }
      } catch {
        // broadcast is best-effort
      }
    },
    onError: (_error, _variables, context) => {
      // Rollback optimistic update
      if (context?.previousSessions) {
        queryClient.setQueryData(['sessions'], context.previousSessions)
      }
      toast({
        title: t('settings.sessions.revokeError'),
        variant: 'destructive',
      })
    },
  })

  const isRevoking = revokeMutation.isPending || revokeOthersMutation.isPending
  const otherSessionsCount = sessions.filter((s) => !s.is_current).length

  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)

  const handlePullToRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['sessions'] })
  }, [queryClient])

  const { pullDistance, isRefreshing: isPtrRefreshing } = usePullToRefresh({
    onRefresh: handlePullToRefresh,
    enabled: isMobile,
  })

  return (
    <div className="space-y-6 relative">
      {/* Pull-to-refresh indicator */}
      {(pullDistance > 0 || isPtrRefreshing) && isMobile && (() => {
        const progress = Math.min(pullDistance / PULL_THRESHOLD, 1)
        const ready = pullDistance >= PULL_THRESHOLD
        const circumference = 2 * Math.PI * 10
        const strokeOffset = circumference * (1 - progress)
        return (
          <div
            className="fixed left-0 right-0 top-0 z-[100] flex items-center justify-center pt-[env(safe-area-inset-top)] h-12 pointer-events-none will-change-transform"
            style={{
              transform: `translateY(${isPtrRefreshing ? 4 : Math.min(pullDistance * 0.6, 56)}px)`,
              opacity: isPtrRefreshing ? 1 : Math.max(progress * 1.2, 0),
              transition: pullDistance === 0 && !isPtrRefreshing
                ? 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.25s ease'
                : 'none',
            }}
            aria-live="polite"
            aria-busy={isPtrRefreshing}
          >
            <div
              className={cn(
                'relative flex items-center justify-center rounded-full h-9 w-9 shadow-md border border-border/40',
                'bg-background/95 backdrop-blur-md',
                isPtrRefreshing && 'animate-pulse'
              )}
              style={{
                transform: `scale(${isPtrRefreshing ? 1 : 0.7 + progress * 0.3})`,
                transition: pullDistance === 0 && !isPtrRefreshing
                  ? 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1)'
                  : 'transform 0.08s ease-out',
              }}
            >
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 36 36" fill="none" aria-hidden>
                <circle
                  cx="18" cy="18" r="10"
                  stroke="hsl(var(--primary) / 0.15)"
                  strokeWidth="2"
                  fill="none"
                />
                {!isPtrRefreshing && (
                  <circle
                    cx="18" cy="18" r="10"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-[stroke-dashoffset] duration-100 ease-out"
                  />
                )}
              </svg>
              {isPtrRefreshing ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
              ) : (
                <ArrowDown
                  className="h-3.5 w-3.5 text-primary/80 transition-transform duration-200 ease-out"
                  style={{ transform: ready ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  aria-hidden
                />
              )}
            </div>
          </div>
        )
      })()}
      <h2 className="text-lg font-semibold">{t('settings.sessions.title')}</h2>

      <section className="space-y-3">
        {isLoading ? (
          <SessionSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <Monitor className="h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t('settings.sessions.loadError')}</p>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t('settings.sessions.retry')}
            </Button>
          </div>
        ) : (
          <div className="rounded-[var(--radius-md)] border border-border/60 divide-y divide-border/40 overflow-hidden">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={cn(
                  'flex items-center gap-3 px-3 py-3',
                  session.is_current && 'bg-primary/5'
                )}
              >
                {/* Platform icon */}
                <div className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] shrink-0',
                  session.is_current ? 'bg-primary/10' : 'bg-muted/60'
                )}>
                  <PlatformIcon platform={session.platform} />
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{session.device}</span>
                    {session.is_current && (
                      <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                        {t('settings.sessions.current')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {session.browser} · {session.is_current
                      ? t('settings.sessions.activeNow')
                      : formatRelativeTime(session.refreshed_at, t)}
                  </p>
                </div>

                {/* Action */}
                {!session.is_current && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 shrink-0 text-muted-foreground hover:text-destructive h-8 px-2"
                    onClick={() => revokeMutation.mutate(session.id)}
                    disabled={isRevoking}
                  >
                    {revokeMutation.isPending && revokeMutation.variables === session.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LogOut className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline text-xs">
                      {revokeMutation.isPending && revokeMutation.variables === session.id
                        ? t('settings.sessions.signingOut')
                        : t('accountSheet.signOut')}
                    </span>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {otherSessionsCount > 0 && (
        <Button
          variant="outline"
          size="sm"
          className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => revokeOthersMutation.mutate()}
          disabled={isRevoking}
        >
          {revokeOthersMutation.isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t('settings.sessions.signingOut')}
            </>
          ) : (
            <>
              <Shield className="h-3.5 w-3.5" />
              {t('settings.sessions.signOutOtherSessions')}
            </>
          )}
        </Button>
      )}
    </div>
  )
}
