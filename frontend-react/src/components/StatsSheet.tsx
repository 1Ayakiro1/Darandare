import { useNavigate } from 'react-router-dom'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import {
  Sheet,
  SheetContent,
  SheetClose,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import { Flame, Award, Bell, TrendingUp, Sparkles, X } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { useQuery } from '@tanstack/react-query'
import { getUnreadCount } from '@/api/notifications'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { cn } from '@/lib/utils'

interface StatsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function StatsSheet({ open, onOpenChange }: StatsSheetProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const { user } = useAuthStore((s) => ({ user: s.user }))
  const { data: unreadNotifications = 0 } = useQuery({
    queryKey: ['notifications', 'unreadCount'],
    queryFn: getUnreadCount,
    enabled: !!user,
    staleTime: 1 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })
  const { level, xpIntoLevel, xpForLevel, streakDays, bestStreak, experience } = useGamificationStore((s) => ({
    level: s.level,
    xpIntoLevel: s.xpIntoLevel,
    xpForLevel: s.xpForLevel,
    streakDays: s.streakDays,
    bestStreak: s.bestStreak,
    experience: s.experience,
  }))

  const xpProgress = xpForLevel > 0 ? Math.min(100, Math.round((xpIntoLevel / xpForLevel) * 100)) : 0
  const xpRemaining = Math.max(xpForLevel - xpIntoLevel, 0)

  const initials =
    user?.nickname
      ?.split(' ')
      .map((p) => p.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('') || 'AU'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={isMobile ? 'bottom' : 'right'} hideCloseButton className="flex flex-col p-0">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b p-4">
          <SheetTitle className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('accountSheet.stats')}
          </SheetTitle>
          <SheetDescription className="sr-only">
            User Statistics
          </SheetDescription>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
              <X className="h-4 w-4" />
            </Button>
          </SheetClose>
        </header>

        <div className="flex flex-1 flex-col overflow-y-auto">
          <div className="px-4 py-5 sm:px-6 sm:py-6">
            {/* Profile */}
            <SheetClose asChild>
              <button
                type="button"
                onClick={() => user && navigate(`/profile/${user.uuid || user.id}`)}
                className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 text-left transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-border/60 bg-background">
                  {user?.avatar ? (
                    <img
                      loading="lazy"
                      src={normalizeR2Url(user.avatar) || user.avatar}
                      alt={user.nickname}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-base font-semibold text-primary">{initials}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{user?.nickname}</p>
                  <Badge variant="secondary" className="mt-1 inline-flex h-5 gap-1 rounded-full px-2 text-xs">
                    <Award className="h-3 w-3" />
                    {t('accountSheet.level', { level })}
                  </Badge>
                </div>
              </button>
            </SheetClose>

            {/* XP Progress */}
            <div className="mt-4 rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('accountSheet.progressToNextLevel')}
                </p>
                <span className="text-sm font-semibold text-foreground">{xpProgress}%</span>
              </div>
              <Progress value={xpProgress} className="h-2" />
              <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
                <span>{t('accountSheet.xpProgress', { current: xpIntoLevel, total: xpForLevel })}</span>
                <span>{t('accountSheet.xpRemaining', { xp: xpRemaining })}</span>
              </div>
            </div>

            {/* Stats grid */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('accountSheet.dailyStreak')}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xl font-semibold text-foreground">
                  <Flame className="h-5 w-5 text-primary" />
                  {t('accountSheet.days', { count: streakDays })}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {bestStreak > 0 && bestStreak !== streakDays
                    ? t('accountSheet.bestStreak', { count: bestStreak })
                    : t('accountSheet.streakDescription')}
                </p>
              </div>
              <div className="rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('accountSheet.notifications')}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xl font-semibold text-foreground">
                  <Bell className="h-5 w-5 text-primary" />
                  {unreadNotifications}
                </p>
                <SheetClose asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2 h-8 w-full border-primary/20 bg-muted/20 text-xs text-primary hover:bg-primary/10"
                    onClick={() => navigate('/notifications')}
                  >
                    {t('accountSheet.reviewInbox')}
                  </Button>
                </SheetClose>
              </div>
            </div>

            {/* Lifetime XP */}
            <div className="mt-4 flex items-center justify-between rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('accountSheet.lifetimeExperience')}
                </p>
                <p className="mt-0.5 text-lg font-semibold text-foreground">{experience} XP</p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary/40" />
            </div>

            <SheetClose asChild>
              <Button
                variant="outline"
                className="mt-4 w-full gap-2 border-border/50"
                onClick={() => navigate('/achievements')}
              >
                <Sparkles className="h-4 w-4" />
                {t('accountSheet.viewAchievements')}
              </Button>
            </SheetClose>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
