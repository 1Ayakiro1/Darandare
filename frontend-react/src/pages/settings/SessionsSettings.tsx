import { useCallback } from 'react'
import {
  ArrowDown,
  CalendarClock,
  Laptop,
  Loader2,
  LogOut,
  Monitor,
  RefreshCw,
  Shield,
  ShieldCheck,
  Smartphone,
  Tablet,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { SettingsSection } from '@/components/settings/SettingsSection'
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
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-lg border border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-4 w-24" />
              {i === 1 && <Skeleton className="h-5 w-28 rounded-full" />}
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          {i !== 1 && <Skeleton className="h-8 w-24 rounded-md" />}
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
      <SettingsSection
        title={t('settings.sessions.title')}
        description={t('settings.sessions.description')}
      >
        {isLoading ? (
          <SessionSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border/60 p-6 text-center">
            <Monitor className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t('settings.sessions.loadError')}</p>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t('settings.sessions.retry')}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-col gap-3 rounded-lg border border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <PlatformIcon platform={session.platform} />
                    <span className="text-sm font-medium">{session.device}</span>
                    {session.is_current && (
                      <Badge variant="secondary" className="text-[10px] gap-1">
                        <ShieldCheck className="h-3 w-3" />
                        {t('settings.sessions.currentSession')}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <LogOut className="h-3 w-3" />
                      {session.browser}
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Shield className="h-3 w-3" />
                      {session.ip || '—'}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" />
                      {session.is_current
                        ? t('settings.sessions.activeNow')
                        : formatRelativeTime(session.refreshed_at, t)}
                    </span>
                  </div>
                </div>

                {!session.is_current && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 w-full sm:w-auto"
                    onClick={() => revokeMutation.mutate(session.id)}
                    disabled={isRevoking}
                  >
                    {revokeMutation.isPending && revokeMutation.variables === session.id ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {t('settings.sessions.signingOut')}
                      </>
                    ) : (
                      <>
                        <LogOut className="h-3.5 w-3.5" />
                        {t('accountSheet.signOut')}
                      </>
                    )}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </SettingsSection>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-border/50 bg-muted/20 p-4">
        <div className="space-y-1">
          <p className="text-sm font-medium">{t('settings.sessions.secureAccount')}</p>
          <p className="text-xs text-muted-foreground">
            {t('settings.sessions.secureAccountDescription')}
          </p>
        </div>
        <Button
          variant="destructive"
          size="sm"
          className="gap-2 shrink-0"
          onClick={() => revokeOthersMutation.mutate()}
          disabled={isRevoking || otherSessionsCount === 0}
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
      </div>
    </div>
  )
}
