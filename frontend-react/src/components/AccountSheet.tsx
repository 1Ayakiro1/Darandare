import { useState } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Pen,
  LayoutList,
  Bell,
  Bookmark,
  FileText,
  HelpCircle,
  LogOut,
  PenSquare,
  Settings,
  User,
  Flame,
  Award,
  Users,
  MessageSquare,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  X,
} from 'lucide-react'
import { logger } from '@/lib/logger'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet'
import { Drawer } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import { FriendsSheet } from '@/components/FriendsSheet'
import { StatsSheet } from '@/components/StatsSheet'
import { useTranslation } from '@/hooks/useTranslation'
import { useQuery } from '@tanstack/react-query'
import { getUnreadCount } from '@/api/notifications'
import { getBookmarksCount } from '@/api/bookmarks'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { useAdminRole } from '@/hooks/useAdminRole'
import { toast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NotificationPopover } from '@/components/NotificationPopover'

export function AccountSheet() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const { isModerator } = useAdminRole()
  const [friendsSheetOpen, setFriendsSheetOpen] = useState(false)
  const [statsSheetOpen, setStatsSheetOpen] = useState(false)
  const { user, logout } = useAuthStore((state) => ({
    user: state.user,
    logout: state.logout,
  }))
  const { data: unreadNotifications = 0 } = useQuery({
    queryKey: ['notifications', 'unreadCount'],
    queryFn: getUnreadCount,
    enabled: !!user,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })
  const { data: readingListCount = 0 } = useQuery({
    queryKey: ['bookmarks', 'count'],
    queryFn: getBookmarksCount,
    enabled: !!user,
    staleTime: 1 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })
  const { level, xpIntoLevel, xpForLevel, streakDays, achievements } = useGamificationStore((state) => ({
    level: state.level,
    xpIntoLevel: state.xpIntoLevel,
    xpForLevel: state.xpForLevel,
    streakDays: state.streakDays,
    achievements: state.achievements,
  }))

  const unlockedAchievementsCount = achievements.filter((a) => a.unlocked).length
  const xpProgress = xpForLevel > 0 ? Math.min(100, Math.round((xpIntoLevel / xpForLevel) * 100)) : 0

  const initials =
    user?.nickname
      ?.split(' ')
      .map((part) => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('') || ''

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/')
    } catch (error) {
      logger.error('Failed to logout:', error)
    }
  }

  if (!user) {
    return (
      <Button
        variant="default"
        size="sm"
        onClick={() => {
          const currentPath = location.pathname + location.search
          if (currentPath !== '/auth' && currentPath !== '/auth?') {
            navigate(`/auth?redirect=${encodeURIComponent(currentPath)}`)
          } else {
            navigate('/auth')
          }
        }}
        className="h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm whitespace-nowrap"
      >
        {t('accountSheet.signIn')}
      </Button>
    )
  }

  const navButtonClass =
    'flex min-h-[44px] w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

  const [open, setOpen] = useState(false)

  const content = (
    <>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b p-4">
        <h2 className="truncate text-base font-semibold text-foreground sm:text-lg">
          {t('accountSheet.workspaceHub')}
        </h2>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {isMobile ? (
            <Drawer.Close asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
                <X className="h-4 w-4" />
              </Button>
            </Drawer.Close>
          ) : (
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          )}
        </div>
      </header>

      <div className="flex flex-1 flex-col overflow-y-auto">
        <div className="px-4 py-5 sm:px-6 sm:py-6">
            {/* Profile row */}
            {isMobile ? (
              <Drawer.Close asChild>
                <button
                  type="button"
                  onClick={() => navigate(`/profile/${user.uuid || user.id}`)}
                  className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 text-left transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-border/60 bg-background">
                    {user.avatar ? (
                      <img
                        loading="lazy"
                        key={user.avatar}
                        src={(() => {
                          const u = normalizeR2Url(user.avatar) || user.avatar
                          const sep = u?.includes('?') ? '&' : '?'
                          return `${u || ''}${sep}v=${user.updatedAt || ''}`
                        })()}
                        alt={user.nickname}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-base font-semibold text-primary">{initials || 'AU'}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{user.nickname}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="secondary" className="h-5 gap-1 rounded-full px-2 text-xs">
                        <Award className="h-3 w-3" />
                        {t('accountSheet.level', { level })}
                      </Badge>
                    </div>
                  </div>
                </button>
              </Drawer.Close>
            ) : (
              <SheetClose asChild>
                <button
                  type="button"
                  onClick={() => navigate(`/profile/${user.uuid || user.id}`)}
                  className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 text-left transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-border/60 bg-background">
                    {user.avatar ? (
                      <img
                        loading="lazy"
                        key={user.avatar}
                        src={(() => {
                          const u = normalizeR2Url(user.avatar) || user.avatar
                          const sep = u?.includes('?') ? '&' : '?'
                          return `${u || ''}${sep}v=${user.updatedAt || ''}`
                        })()}
                        alt={user.nickname}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-base font-semibold text-primary">{initials || 'AU'}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{user.nickname}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="secondary" className="h-5 gap-1 rounded-full px-2 text-xs">
                        <Award className="h-3 w-3" />
                        {t('accountSheet.level', { level })}
                      </Badge>
                    </div>
                  </div>
                </button>
              </SheetClose>
            )}

            {/* Stats row */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setStatsSheetOpen(true)
                  if (isMobile) setOpen(false)
                }}
                className="flex flex-col items-center gap-1 rounded-[var(--radius-md)] border border-border/50 bg-surface-subtle py-3 transition-colors hover:bg-surface-hover hover:border-primary/20 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              >
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">{xpProgress}%</span>
                <span className="text-[10px] text-muted-foreground">XP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatsSheetOpen(true)
                  if (isMobile) setOpen(false)
                }}
                className="flex flex-col items-center gap-1 rounded-[var(--radius-md)] border border-border/50 bg-surface-subtle py-3 transition-colors hover:bg-surface-hover hover:border-primary/20 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              >
                <Flame className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">{streakDays}</span>
                <span className="text-[10px] text-muted-foreground">{t('accountSheet.days', { count: streakDays })}</span>
              </button>
              {isMobile ? (
                <Drawer.Close asChild>
                  <button
                    type="button"
                    onClick={() => navigate('/notifications')}
                    className="relative flex flex-col items-center gap-1 rounded-[var(--radius-md)] border border-border/50 bg-surface-subtle py-3 transition-colors hover:bg-surface-hover hover:border-primary/20 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  >
                    <Bell className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">{unreadNotifications}</span>
                    <span className="text-[10px] text-muted-foreground">{t('accountSheet.notifications')}</span>
                    {unreadNotifications > 0 && (
                      <span className="absolute right-2 top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                        {unreadNotifications > 9 ? '9+' : unreadNotifications}
                      </span>
                    )}
                  </button>
                </Drawer.Close>
              ) : (
                <SheetClose asChild>
                  <button
                    type="button"
                    onClick={() => navigate('/notifications')}
                    className="relative flex flex-col items-center gap-1 rounded-[var(--radius-md)] border border-border/50 bg-surface-subtle py-3 transition-colors hover:bg-surface-hover hover:border-primary/20 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  >
                    <Bell className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">{unreadNotifications}</span>
                    <span className="text-[10px] text-muted-foreground">{t('accountSheet.notifications')}</span>
                    {unreadNotifications > 0 && (
                      <span className="absolute right-2 top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                        {unreadNotifications > 9 ? '9+' : unreadNotifications}
                      </span>
                    )}
                  </button>
                </SheetClose>
              )}
            </div>

            {isMobile ? (
              <Drawer.Close asChild>
                <Button
                  variant="outline"
                  className="mt-3 w-full gap-2 border-border/50"
                  onClick={() => {
                    setStatsSheetOpen(true)
                    setOpen(false)
                  }}
                >
                  <TrendingUp className="h-4 w-4" />
                  {t('accountSheet.viewStats')}
                </Button>
              </Drawer.Close>
            ) : (
              <SheetClose asChild>
                <Button
                  variant="outline"
                  className="mt-3 w-full gap-2 border-border/50"
                  onClick={() => setStatsSheetOpen(true)}
                >
                  <TrendingUp className="h-4 w-4" />
                  {t('accountSheet.viewStats')}
                </Button>
              </SheetClose>
            )}

            {/* Quick actions */}
            <section className="mt-6 space-y-2">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t('accountSheet.quickActions')}
              </p>
              <nav className="space-y-1">
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate(`/profile/${user.uuid || user.id}`)}>
                      <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.viewProfile')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate(`/profile/${user.uuid || user.id}`)}>
                      <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.viewProfile')}
                    </Button>
                  </SheetClose>
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button
                      variant="ghost"
                      className={cn(navButtonClass, 'justify-start')}
                      onClick={() => navigate('/community/articles/create')}
                    >
                      <PenSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.writeStory')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button
                      variant="ghost"
                      className={cn(navButtonClass, 'justify-start')}
                      onClick={() => navigate('/community/articles/create')}
                    >
                      <PenSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.writeStory')}
                    </Button>
                  </SheetClose>
                )}
                {/* New Editor Links */}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button
                      variant="ghost"
                      className={cn(navButtonClass, 'justify-start text-primary')}
                      onClick={() => navigate('/editor/new')}
                    >
                      <Pen className="h-4 w-4 shrink-0 text-primary" />
                      {t('nav.create_article')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button
                      variant="ghost"
                      className={cn(navButtonClass, 'justify-start text-primary')}
                      onClick={() => navigate('/editor/new')}
                    >
                      <Pen className="h-4 w-4 shrink-0 text-primary" />
                      {t('nav.create_article')}
                    </Button>
                  </SheetClose>
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button
                      variant="ghost"
                      className={cn(navButtonClass, 'justify-start text-primary')}
                      onClick={() => navigate('/my-articles')}
                    >
                      <LayoutList className="h-4 w-4 shrink-0 text-primary" />
                      {t('nav.my_articles')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button
                      variant="ghost"
                      className={cn(navButtonClass, 'justify-start text-primary')}
                      onClick={() => navigate('/my-articles')}
                    >
                      <LayoutList className="h-4 w-4 shrink-0 text-primary" />
                      {t('nav.my_articles')}
                    </Button>
                  </SheetClose>
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => {
                      setFriendsSheetOpen(true)
                      setOpen(false)
                    }}>
                      <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.friends')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => setFriendsSheetOpen(true)}>
                      <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.friends')}
                    </Button>
                  </SheetClose>
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/settings/profile', { state: { from: location.pathname } })}>
                      <Settings className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.settings')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/settings/profile', { state: { from: location.pathname } })}>
                      <Settings className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.settings')}
                    </Button>
                  </SheetClose>
                )}
                {isModerator && (
                  isMobile ? (
                    <Drawer.Close asChild>
                      <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/admin')}>
                        <ShieldCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {t('admin.title')}
                      </Button>
                    </Drawer.Close>
                  ) : (
                    <SheetClose asChild>
                      <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/admin')}>
                        <ShieldCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {t('admin.title')}
                      </Button>
                    </SheetClose>
                  )
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/achievements')}>
                      <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.viewAchievements')}
                      {unlockedAchievementsCount > 0 && (
                        <Badge variant="secondary" className="ml-auto rounded-full px-2 py-0 text-xs">
                          {unlockedAchievementsCount}
                        </Badge>
                      )}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/achievements')}>
                      <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.viewAchievements')}
                      {unlockedAchievementsCount > 0 && (
                        <Badge variant="secondary" className="ml-auto rounded-full px-2 py-0 text-xs">
                          {unlockedAchievementsCount}
                        </Badge>
                      )}
                    </Button>
                  </SheetClose>
                )}
              </nav>
            </section>

            <Separator className="my-4" />

            {/* Keep exploring */}
            <section className="space-y-2">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t('accountSheet.keepExploring')}
              </p>
              <nav className="space-y-1">
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-between')} onClick={() => navigate('/reading-list')}>
                      <span className="flex items-center gap-3">
                        <Bookmark className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {t('accountSheet.readingList')}
                      </span>
                      {readingListCount > 0 && (
                        <Badge variant="secondary" className="rounded-full px-2 py-0 text-xs">
                          {readingListCount}
                        </Badge>
                      )}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-between')} onClick={() => navigate('/reading-list')}>
                      <span className="flex items-center gap-3">
                        <Bookmark className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {t('accountSheet.readingList')}
                      </span>
                      {readingListCount > 0 && (
                        <Badge variant="secondary" className="rounded-full px-2 py-0 text-xs">
                          {readingListCount}
                        </Badge>
                      )}
                    </Button>
                  </SheetClose>
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/drafts')}>
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.drafts')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/drafts')}>
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.drafts')}
                    </Button>
                  </SheetClose>
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/feedback')}>
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.feedback')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => navigate('/feedback')}>
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.feedback')}
                    </Button>
                  </SheetClose>
                )}
                {isMobile ? (
                  <Drawer.Close asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => toast({ title: t('common.inDevelopment') })}>
                      <HelpCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.helpCenter')}
                    </Button>
                  </Drawer.Close>
                ) : (
                  <SheetClose asChild>
                    <Button variant="ghost" className={cn(navButtonClass, 'justify-start')} onClick={() => toast({ title: t('common.inDevelopment') })}>
                      <HelpCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.helpCenter')}
                    </Button>
                  </SheetClose>
                )}
              </nav>
            </section>
          </div>

          {/* Footer: extra bottom padding on mobile so bottom bar doesn't overlap */}
          <div className="mt-auto shrink-0 border-t border-border/50 bg-surface-subtle px-4 pt-4 pb-4 sm:px-6 max-md:pb-[calc(4rem+1rem+env(safe-area-inset-bottom,0px))]">
            <Button variant="outline" className="w-full gap-2 border-border/50" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              {t('accountSheet.signOut')}
            </Button>
          </div>
        </div>
      </>
    )

  return (
    <>
      {/* Notification popover — hidden on mobile (bottom bar handles it), visible on lg+ */}
      <NotificationPopover />
      {isMobile ? (
        <Drawer open={open} onOpenChange={setOpen} direction="bottom">
          <Drawer.Trigger asChild>
            <button
              className={cn(
                'relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-border/60 bg-muted transition-colors hover:border-primary/40 hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
              )}
              aria-label={t('accountSheet.openMenu')}
            >
              {user.avatar ? (
                <img
                  loading="lazy"
                  key={user.avatar}
                  src={(() => {
                    const u = normalizeR2Url(user.avatar) || user.avatar
                    const sep = u?.includes('?') ? '&' : '?'
                    return `${u || ''}${sep}v=${user.updatedAt || ''}`
                  })()}
                  alt={user.nickname}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs sm:text-sm font-semibold text-primary">{initials}</span>
              )}
            </button>
          </Drawer.Trigger>
          <Drawer.Content className="h-[92vh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
            {content}
          </Drawer.Content>
        </Drawer>
      ) : (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              className={cn(
                'relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-border/60 bg-muted transition-colors hover:border-primary/40 hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
              )}
              aria-label={t('accountSheet.openMenu')}
            >
              {user.avatar ? (
                <img
                  loading="lazy"
                  key={user.avatar}
                  src={(() => {
                    const u = normalizeR2Url(user.avatar) || user.avatar
                    const sep = u?.includes('?') ? '&' : '?'
                    return `${u || ''}${sep}v=${user.updatedAt || ''}`
                  })()}
                  alt={user.nickname}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs sm:text-sm font-semibold text-primary">{initials}</span>
              )}
            </button>
          </SheetTrigger>
          <SheetContent side="right" hideCloseButton className="flex flex-col p-0 [&>button]:hidden">
            {content}
          </SheetContent>
        </Sheet>
      )}
      <FriendsSheet open={friendsSheetOpen} onOpenChange={setFriendsSheetOpen} />
      <StatsSheet open={statsSheetOpen} onOpenChange={setStatsSheetOpen} />
    </>
  )
}
