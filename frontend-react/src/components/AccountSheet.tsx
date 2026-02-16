import { useState, type ReactNode } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Bookmark,
  FileText,
  HelpCircle,
  LogOut,
  MessageCircle,
  PenSquare,
  Scale,
  Send,
  Settings,
  Share2,
  User,
  Flame,
  Users,
  MessageSquare,
  Newspaper,
  GitBranch,
  Sparkles,
  ShieldCheck,
  X,
  FolderPlus,
  Crown,
} from 'lucide-react'
import { logger } from '@/lib/logger'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Drawer } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import { FriendsSheet } from '@/components/FriendsSheet'
import { useTranslation } from '@/hooks/useTranslation'
import { useQuery } from '@tanstack/react-query'
import { getUnreadCount } from '@/api/notifications'
import { getBookmarksCount } from '@/api/bookmarks'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { useAdminRole } from '@/hooks/useAdminRole'
import { useSubscription } from '@/hooks/useSubscription'
import { toast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NotificationPopover } from '@/components/NotificationPopover'
import { ResponsiveModal } from '@/components/ui/responsive-modal'

const communityLinks = [
  { key: 'discord', icon: MessageCircle, href: 'https://discord.gg/9aR7KyjAYX' },
  { key: 'telegram', icon: Send, href: 'https://t.me/AetherisNews' },
]

export function AccountSheet() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const { isModerator } = useAdminRole()
  const [friendsSheetOpen, setFriendsSheetOpen] = useState(false)
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false)
  const [open, setOpen] = useState(false)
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
  const { isVoyager } = useSubscription()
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
      toast({ title: t('accountSheet.signedOut') })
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
    'flex min-h-[44px] w-full justify-start items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

  const NavItem = ({
    onClick,
    children,
    className,
  }: {
    onClick: () => void
    children: ReactNode
    className?: string
  }) => {
    const btn = (
      <Button variant="ghost" className={cn(navButtonClass, className)} onClick={onClick}>
        {children}
      </Button>
    )
    return isMobile ? <Drawer.Close asChild>{btn}</Drawer.Close> : <SheetClose asChild>{btn}</SheetClose>
  }

  const content = (
    <>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b p-4">
        {isMobile ? (
          <Drawer.Title className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('accountSheet.accountMenu')}
          </Drawer.Title>
        ) : (
          <SheetTitle className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('accountSheet.accountMenu')}
          </SheetTitle>
        )}
        <span className="sr-only">
          {isMobile ? <Drawer.Description>{t('accountSheet.accountMenu')}</Drawer.Description> : <SheetDescription>{t('accountSheet.accountMenu')}</SheetDescription>}
        </span>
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

      <div className="flex min-h-0 flex-1 flex-col items-stretch overflow-y-auto">
        <div className="w-full min-w-0 shrink-0 px-4 py-5 text-left sm:px-6 sm:py-6 max-md:pb-[calc(4.5rem+1.5rem+env(safe-area-inset-bottom,0px))]">
            {/* Mangalib-style: avatar + nickname + Bookmark + Bell inline */}
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] px-1 py-1">
              {isMobile ? (
                <Drawer.Close asChild>
                  <button
                    type="button"
                    onClick={() => navigate(`/profile/${user.uuid || user.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-[var(--radius-sm)] -m-1 p-1"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-border/40 bg-muted">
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
                        <span className="text-xs font-semibold text-primary">{initials || 'AU'}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{user.nickname}</p>
                      <p className="truncate text-xs text-muted-foreground">{t('accountSheet.level', { level })}</p>
                    </div>
                  </button>
                </Drawer.Close>
              ) : (
                <SheetClose asChild>
                  <button
                    type="button"
                    onClick={() => navigate(`/profile/${user.uuid || user.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-[var(--radius-sm)] -m-1 p-1"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-border/40 bg-muted">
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
                        <span className="text-xs font-semibold text-primary">{initials || 'AU'}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{user.nickname}</p>
                      <p className="truncate text-xs text-muted-foreground">{t('accountSheet.level', { level })}</p>
                    </div>
                  </button>
                </SheetClose>
              )}
              {isMobile ? (
                <>
                  <Drawer.Close asChild>
                    <button
                      type="button"
                      onClick={() => navigate('/reading-list')}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-[var(--radius-sm)] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 -m-1 p-1"
                      aria-label={t('accountSheet.readingList')}
                    >
                      <Bookmark className="h-4 w-4" />
                      {readingListCount > 0 && <span className="text-xs">{readingListCount > 9 ? '9+' : readingListCount}</span>}
                    </button>
                  </Drawer.Close>
                  <Drawer.Close asChild>
                    <button
                      type="button"
                      onClick={() => navigate('/notifications')}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-[var(--radius-sm)] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 -m-1 p-1"
                      aria-label={t('accountSheet.notifications')}
                    >
                      <Bell className="h-4 w-4" />
                      {unreadNotifications > 0 && <span className="text-xs">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
                    </button>
                  </Drawer.Close>
                </>
              ) : (
                <>
                  <SheetClose asChild>
                    <button
                      type="button"
                      onClick={() => navigate('/reading-list')}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-[var(--radius-sm)] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 -m-1 p-1"
                      aria-label={t('accountSheet.readingList')}
                    >
                      <Bookmark className="h-4 w-4" />
                      {readingListCount > 0 && <span className="text-xs">{readingListCount > 9 ? '9+' : readingListCount}</span>}
                    </button>
                  </SheetClose>
                  <SheetClose asChild>
                    <button
                      type="button"
                      onClick={() => navigate('/notifications')}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-[var(--radius-sm)] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 -m-1 p-1"
                      aria-label={t('accountSheet.notifications')}
                    >
                      <Bell className="h-4 w-4" />
                      {unreadNotifications > 0 && <span className="text-xs">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
                    </button>
                  </SheetClose>
                </>
              )}
            </div>

            {/* Two cards: streak (left) and subscription (right) — Mangalib style */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Card className="overflow-hidden border-border/60">
                <CardContent className="flex flex-col gap-0.5 p-3">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Flame className="h-3.5 w-3.5 text-primary/80" />
                    {t('accountSheet.streakLabel')}
                  </span>
                  <span className="text-sm font-medium text-foreground">{t('accountSheet.days', { count: streakDays })}</span>
                </CardContent>
              </Card>
              {isMobile ? (
                <Drawer.Close asChild>
                  <button type="button" onClick={() => navigate('/settings/billing')} className="text-left">
                    <Card className={cn('overflow-hidden transition-colors hover:bg-accent/50', isVoyager ? 'border-primary/40 bg-primary/5' : 'border-destructive/40 bg-destructive/5')}>
                      <CardContent className="flex flex-col gap-0.5 p-3">
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Crown className={cn('h-3.5 w-3.5', isVoyager ? 'text-primary' : 'text-destructive/80')} />
                          {t('accountSheet.subscriptionLabel')}
                        </span>
                        <span className={cn('text-sm font-medium', isVoyager ? 'text-foreground' : 'text-destructive')}>
                          {isVoyager ? t('accountSheet.subscriptionActive') : t('accountSheet.subscriptionInactive')}
                        </span>
                      </CardContent>
                    </Card>
                  </button>
                </Drawer.Close>
              ) : (
                <SheetClose asChild>
                  <button type="button" onClick={() => navigate('/settings/billing')} className="text-left">
                    <Card className={cn('overflow-hidden transition-colors hover:bg-accent/50', isVoyager ? 'border-primary/40 bg-primary/5' : 'border-destructive/40 bg-destructive/5')}>
                      <CardContent className="flex flex-col gap-0.5 p-3">
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Crown className={cn('h-3.5 w-3.5', isVoyager ? 'text-primary' : 'text-destructive/80')} />
                          {t('accountSheet.subscriptionLabel')}
                        </span>
                        <span className={cn('text-sm font-medium', isVoyager ? 'text-foreground' : 'text-destructive')}>
                          {isVoyager ? t('accountSheet.subscriptionActive') : t('accountSheet.subscriptionInactive')}
                        </span>
                      </CardContent>
                    </Card>
                  </button>
                </SheetClose>
              )}
            </div>

            {/* XP progress bar */}
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="text-muted-foreground">XP</span>
                <span className="font-medium text-foreground">{xpProgress}%</span>
              </div>
              <Progress value={xpProgress} className="h-1.5" />
            </div>

            {/* CTA: Подробнее о Premium */}
            {isMobile ? (
              <Drawer.Close asChild>
                <Button variant="default" size="sm" className="mt-3 w-full" onClick={() => navigate('/settings/billing')}>
                  <Crown className="mr-2 h-4 w-4" />
                  {t('accountSheet.moreAboutPremium')}
                </Button>
              </Drawer.Close>
            ) : (
              <SheetClose asChild>
                <Button variant="default" size="sm" className="mt-3 w-full" onClick={() => navigate('/settings/billing')}>
                  <Crown className="mr-2 h-4 w-4" />
                  {t('accountSheet.moreAboutPremium')}
                </Button>
              </SheetClose>
            )}

            <Accordion type="single" collapsible defaultValue="profile" className="mt-6 w-full text-left">
              <AccordionItem value="profile" className="border-b border-border/60">
                <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline">
                  {t('accountSheet.sectionProfile')}
                </AccordionTrigger>
                <AccordionContent className="px-0 pb-2 pt-0 [&>div]:px-0">
                  <nav className="space-y-1">
                    <NavItem onClick={() => navigate(`/profile/${user.uuid || user.id}`)}>
                      <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.viewProfile')}
                    </NavItem>
                    <NavItem onClick={() => { setFriendsSheetOpen(true); if (isMobile) setOpen(false) }}>
                      <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.friends')}
                    </NavItem>
                    <NavItem onClick={() => navigate('/settings/profile', { state: { from: location.pathname } })}>
                      <Settings className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.settings')}
                    </NavItem>
                    {isModerator && (
                      <NavItem onClick={() => navigate('/admin')}>
                        <ShieldCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {t('admin.title')}
                      </NavItem>
                    )}
                    <NavItem onClick={() => navigate('/achievements')} className="justify-between">
                      <span className="flex items-center gap-3">
                        <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {t('accountSheet.viewAchievements')}
                      </span>
                      {unlockedAchievementsCount > 0 && (
                        <Badge variant="secondary" className="rounded-full px-2 py-0 text-xs">
                          {unlockedAchievementsCount}
                        </Badge>
                      )}
                    </NavItem>
                  </nav>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="content" className="border-b border-border/60">
                <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline">
                  {t('accountSheet.sectionContent')}
                </AccordionTrigger>
                <AccordionContent className="px-0 pb-2 pt-0 [&>div]:px-0">
                  <nav className="space-y-1">
                    <NavItem onClick={() => navigate('/community/articles/create')}>
                      <PenSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.writeStory')}
                    </NavItem>
                    <NavItem onClick={() => navigate('/drafts')}>
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.drafts')}
                    </NavItem>
                    <NavItem onClick={() => navigate('/reading-list')} className="justify-between">
                      <span className="flex items-center gap-3">
                        <Bookmark className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {t('accountSheet.readingList')}
                      </span>
                      {readingListCount > 0 && (
                        <Badge variant="secondary" className="rounded-full px-2 py-0 text-xs">
                          {readingListCount}
                        </Badge>
                      )}
                    </NavItem>
                    <NavItem onClick={() => navigate('/collections')}>
                      <FolderPlus className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.collections')}
                    </NavItem>
                  </nav>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="platform" className="border-b border-border/60">
                <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline">
                  {t('accountSheet.sectionPlatform')}
                </AccordionTrigger>
                <AccordionContent className="px-0 pb-2 pt-0 [&>div]:px-0">
                  <nav className="space-y-1">
                    <NavItem onClick={() => navigate('/news')}>
                      <Newspaper className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('header.news')}
                    </NavItem>
                    <NavItem onClick={() => navigate('/changes')}>
                      <GitBranch className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('header.changes')}
                    </NavItem>
                    <NavItem onClick={() => navigate('/rules')}>
                      <Scale className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('header.rules')}
                    </NavItem>
                    <NavItem onClick={() => navigate('/faq')}>
                      <HelpCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('header.faq')}
                    </NavItem>
                    <NavItem onClick={() => setIsSocialModalOpen(true)}>
                      <Share2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('header.socialNetworks')}
                    </NavItem>
                  </nav>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="support" className="border-b border-border/60">
                <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline">
                  {t('accountSheet.sectionSupport')}
                </AccordionTrigger>
                <AccordionContent className="px-0 pb-2 pt-0 [&>div]:px-0">
                  <nav className="space-y-1">
                    <NavItem onClick={() => navigate('/feedback')}>
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.feedback')}
                    </NavItem>
                    <NavItem onClick={() => toast({ title: t('common.inDevelopment') })}>
                      <HelpCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {t('accountSheet.helpCenter')}
                    </NavItem>
                  </nav>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* Red logout button at bottom — Mangalib style */}
            <Button
              variant="destructive"
              size="sm"
              className="mt-6 w-full"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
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
          <Drawer.Content className="h-[96dvh] min-h-[92vh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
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
      <ResponsiveModal open={isSocialModalOpen} onOpenChange={setIsSocialModalOpen}>
        <ResponsiveModal.Content className="sm:max-w-md">
          <ResponsiveModal.Header>
            <ResponsiveModal.Title>{t('header.socialNetworks')}</ResponsiveModal.Title>
            <ResponsiveModal.Description>
              {t('header.socialNetworksDescription')}
            </ResponsiveModal.Description>
          </ResponsiveModal.Header>
          <div className="flex items-center justify-center gap-4 py-4">
            {communityLinks.map((link) => {
              const Icon = link.icon
              return (
                <a
                  key={link.key}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 p-4 rounded-[var(--radius-md)] border border-border hover:bg-accent transition-colors"
                >
                  <Icon className="h-6 w-6" />
                  <span className="text-sm font-medium">{t(`header.${link.key}`)}</span>
                </a>
              )
            })}
          </div>
        </ResponsiveModal.Content>
      </ResponsiveModal>
    </>
  )
}
