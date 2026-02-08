/**
 * ProfilePage — полный редизайн с нуля
 * Стиль: AuthPage, PricingPage, AchievementsPage, ForumLandingPage
 */

import { useEffect, useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Flame,
  Github,
  Globe,
  Link2,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Settings,
  Share2,
  Copy,
  Check,
  Flag,
  UserPlus,
  UserMinus,
  Trophy,
  Users,
  Heart,
  NotebookPen,
  PenSquare,
  Send,
  Twitter,
  Shield,
  ShieldCheck,
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useProfileDetailsStore, type ProfileDetails } from '@/stores/profileDetailsStore'
import { getUserProfile } from '@/api/profile'
import { followUser, unfollowUser, checkFollowStatus } from '@/api/follow'
import { logger } from '@/lib/logger'
import { Button } from '@/components/ui/button'
import { CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AccountSheet } from '@/components/AccountSheet'
import { ArticleCard } from '@/components/ArticleCard'
import { PillsGroup } from '@/components/ui/pills-group'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollableWithVerticalFade } from '@/components/ScrollableWithVerticalFade'
import { useGamificationStore } from '@/stores/gamificationStore'
import { shallow } from 'zustand/shallow'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/components/ui/use-toast'
import { RateLimitError } from '@/lib/errors'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { getRoleByUuid, ROLE_BY_UUID } from '@/config/admins'
import { normalizeR2Url } from '@/lib/r2-url-helper'

const HEADER_CLASS =
  'fixed inset-x-0 top-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out'
const HEADER_INNER =
  'container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6'
const BACK_BTN =
  'gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3'
const CARD_BASE =
  'rounded-[var(--radius-lg)] border-2 border-border/50 transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 hover:bg-surface-hover'
const SIDEBAR_CARD = 'rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm'
const EMPTY_STATE =
  'flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border/60 bg-surface-subtle py-16 px-4'

function ProfileSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6 animate-pulse">
      <section className="space-y-4">
        <div className="relative overflow-hidden rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle">
          <div className="aspect-[16/9] sm:aspect-[3/1] md:aspect-[21/8] w-full bg-surface-subtle0" />
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4 sm:p-5 md:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6 lg:gap-8">
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
              <div className="h-14 w-14 rounded-[var(--radius-sm)] bg-muted shrink-0 sm:h-16 sm:w-16 md:h-[4.5rem] md:w-[4.5rem]" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-5 w-36 bg-muted rounded sm:w-44" />
                <div className="h-4 w-28 bg-muted/80 rounded" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-9 rounded-[var(--radius-sm)] bg-muted shrink-0" />
              <div className="h-9 w-24 rounded-[var(--radius-sm)] bg-muted shrink-0" />
            </div>
          </div>
        </div>
      </section>
      <div className="relative flex gap-2 overflow-x-auto pb-1">
        <Skeleton className="h-10 w-24 rounded-[var(--radius-md)] shrink-0" />
        <Skeleton className="h-10 w-28 rounded-[var(--radius-md)] shrink-0" />
        <Skeleton className="h-10 w-24 rounded-[var(--radius-md)] shrink-0" />
      </div>
      {/* Мобильный сайдбар: горизонтальная прокрутка карточек — skeleton */}
      <div className="lg:hidden overflow-hidden">
        <div className="flex h-[12rem] gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden flex flex-col"
            >
              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50">
                  <Skeleton className="h-4 w-20" />
                </div>
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-2 w-3/4" />
                  <Skeleton className="h-2 w-1/2" />
                  <Skeleton className="h-2 w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className={cn(CARD_BASE, 'h-48')} />
        <div className={cn(CARD_BASE, 'h-48')} />
      </div>
    </div>
  )
}

function LevelCard({
  level,
  xpProgress,
  xpCurrent,
  xpRequired,
  streak,
  fillHeight,
}: {
  level: number
  xpProgress: number
  xpCurrent: number
  xpRequired: number
  streak: number
  fillHeight?: boolean
}) {
  const { t } = useTranslation()
  return (
    <div className={cn(SIDEBAR_CARD, fillHeight && 'flex flex-1 flex-col min-h-0')}>
      <div className={cn('p-4', fillHeight && 'flex flex-col flex-1 min-h-0')}>
        <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('profile.level', { level })}</span>
        </div>
        {fillHeight ? (
          <ScrollableWithVerticalFade>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">{t('profile.progress')}</span>
                <span className="font-medium">{xpProgress}%</span>
              </div>
              <Progress value={xpProgress} className="h-1.5" />
              <p className="text-[10px] text-muted-foreground">
                {xpCurrent} / {xpRequired} {t('profile.xp')} · {t('profile.xpRemaining', { xp: Math.max(xpRequired - xpCurrent, 0) })}
              </p>
            </div>
          </ScrollableWithVerticalFade>
        ) : (
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{t('profile.progress')}</span>
              <span className="font-medium">{xpProgress}%</span>
            </div>
            <Progress value={xpProgress} className="h-1.5" />
            <p className="text-[10px] text-muted-foreground">
              {xpCurrent} / {xpRequired} {t('profile.xp')} · {t('profile.xpRemaining', { xp: Math.max(xpRequired - xpCurrent, 0) })}
            </p>
          </div>
        )}
        {streak > 0 && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/50">
            <Flame className="h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="text-[10px] text-muted-foreground">{t('profile.activityStreak')}</p>
              <p className="text-xs font-semibold">{t('profile.streakDays', { count: streak })}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function AchievementsCard({ achievements, fillHeight }: { achievements: Array<{ id: string; title: string; unlocked: boolean }>; fillHeight?: boolean }) {
  const { t } = useTranslation()
  const unlocked = achievements.filter((a) => a.unlocked).slice(0, 3)
  if (unlocked.length === 0) return null

  return (
    <div className={cn(SIDEBAR_CARD, fillHeight && 'flex flex-1 flex-col min-h-0')}>
      <div className={cn('p-4', fillHeight && 'flex flex-col flex-1 min-h-0')}>
        <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('profile.achievements')}</span>
        </div>
        {fillHeight ? (
          <ScrollableWithVerticalFade>
            <div className="space-y-1">
              {unlocked.map((a) => (
                <div key={a.id} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-surface-hover">
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <p className="text-xs font-medium line-clamp-1">{a.title}</p>
                </div>
              ))}
              {achievements.filter((a) => a.unlocked).length > 3 && (
                <p className="text-[10px] text-muted-foreground text-center pt-1">
                  {t('profile.moreAchievements', { count: achievements.filter((a) => a.unlocked).length - 3 })}
                </p>
              )}
            </div>
          </ScrollableWithVerticalFade>
        ) : (
          <div className="space-y-1">
            {unlocked.map((a) => (
              <div key={a.id} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-surface-hover">
                <Trophy className="h-3.5 w-3.5 shrink-0 text-primary" />
                <p className="text-xs font-medium line-clamp-1">{a.title}</p>
              </div>
            ))}
            {achievements.filter((a) => a.unlocked).length > 3 && (
              <p className="text-[10px] text-muted-foreground text-center pt-1">
                {t('profile.moreAchievements', { count: achievements.filter((a) => a.unlocked).length - 3 })}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function CommentsTab({
  comments,
  onArticleClick,
}: {
  comments: Array<{ id: string; text: string; createdAt: string; article: { id: string; title: string } }>
  onArticleClick: (id: string) => void
}) {
  const { t } = useTranslation()
  if (comments.length === 0) {
    return (
      <div className={EMPTY_STATE}>
        <MessageSquare className="h-12 w-12 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">{t('profile.noComments')}</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {comments.map((c, idx) => (
        <motion.article
          key={c.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.4) }}
          className={cn(CARD_BASE, 'cursor-pointer')}
        >
          <CardContent className="p-4 sm:p-5">
            <button
              onClick={() => onArticleClick(c.article.id)}
              className="text-left w-full group"
            >
              <p className="text-sm font-semibold text-primary group-hover:underline line-clamp-2">
                {c.article.title}
              </p>
            </button>
            <p className="mt-2 text-sm text-foreground/90 line-clamp-3">{c.text}</p>
            <p className="mt-2 text-[11px] text-muted-foreground">
              {new Date(c.createdAt).toLocaleDateString('ru-RU', { month: 'short', day: 'numeric' })}
            </p>
          </CardContent>
        </motion.article>
      ))}
    </div>
  )
}

function BookmarksTab({
  bookmarks,
  onArticleClick,
}: {
  bookmarks: Array<{
    id: string
    createdAt: string
    article: { id: string; title: string; excerpt?: string | null; previewImage?: string | null }
  }>
  onArticleClick: (id: string) => void
}) {
  const { t } = useTranslation()
  if (bookmarks.length === 0) {
    return (
      <div className={EMPTY_STATE}>
        <Bookmark className="h-12 w-12 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">{t('profile.noBookmarks')}</p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3">
      {bookmarks.map((b, idx) => (
        <motion.article
          key={b.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.4) }}
          className={cn(CARD_BASE, 'cursor-pointer')}
          onClick={() => onArticleClick(b.article.id)}
        >
          <CardContent className="p-4 sm:p-5">
            <p className="text-sm font-semibold line-clamp-2">{b.article.title}</p>
            {b.article.excerpt && (
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{b.article.excerpt}</p>
            )}
          </CardContent>
        </motion.article>
      ))}
    </div>
  )
}

function ActivityFeedCard({
  activities,
  fillHeight,
}: {
  activities: Array<{ id: string; title: string; timestamp: string; icon: string; xp?: number }>
  fillHeight?: boolean
}) {
  const { t, language } = useTranslation()
  if (activities.length === 0) return null

  return (
    <div className={cn(SIDEBAR_CARD, fillHeight && 'flex flex-1 flex-col min-h-0')}>
      <div className={cn('p-4', fillHeight && 'flex flex-col flex-1 min-h-0')}>
        <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('profile.recentActivity')}</span>
        </div>
        {fillHeight ? (
          <ScrollableWithVerticalFade>
            <div className="space-y-1">
              {activities.slice(0, 5).map((a) => (
                <div key={a.id} className="rounded-[var(--radius-md)] px-2 py-2 hover:bg-surface-hover">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs font-medium">{a.title}</p>
                    {a.xp != null && a.xp > 0 && (
                      <span className="text-[10px] font-semibold text-primary">+{a.xp} XP</span>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {new Date(a.timestamp).toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                    })}
                  </p>
                </div>
              ))}
            </div>
          </ScrollableWithVerticalFade>
        ) : (
          <div className="space-y-1">
            {activities.slice(0, 5).map((a) => (
              <div key={a.id} className="rounded-[var(--radius-md)] px-2 py-2 hover:bg-surface-hover">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-medium">{a.title}</p>
                  {a.xp != null && a.xp > 0 && (
                    <span className="text-[10px] font-semibold text-primary">+{a.xp} XP</span>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {new Date(a.timestamp).toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** Карточка статистики — стиль как LevelCard/AchievementsCard (followers вынесены в блок профиля) */
function StatsCard({
  articles,
  likes,
  comments,
  fillHeight,
}: { articles: number; likes: number; comments: number; fillHeight?: boolean }) {
  const { t } = useTranslation()
  const items = [
    { icon: NotebookPen, value: articles, label: t('profile.articlesCount') },
    { icon: Heart, value: likes, label: t('profile.likesCount') },
    { icon: MessageSquare, value: comments, label: t('profile.commentsCount') },
  ]
  return (
    <div className={cn(SIDEBAR_CARD, fillHeight && 'flex flex-1 flex-col min-h-0')}>
      <div className={cn('p-4', fillHeight && 'flex flex-col flex-1 min-h-0')}>
        <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
          <span className="text-sm font-semibold text-foreground">{t('profile.statsLabel')}</span>
        </div>
        {fillHeight ? (
          <ScrollableWithVerticalFade>
            <div className="space-y-1">
              {items.map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-surface-hover">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-primary opacity-80" />
                  <div className="flex flex-1 items-baseline justify-between gap-2 min-w-0">
                    <span className="text-xs text-muted-foreground truncate">{label}</span>
                    <span className="text-xs font-semibold text-foreground shrink-0">{value}</span>
                  </div>
                </div>
              ))}
            </div>
          </ScrollableWithVerticalFade>
        ) : (
          <div className="space-y-1">
            {items.map(({ icon: Icon, value, label }) => (
              <div key={label} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-surface-hover">
                <Icon className="h-3.5 w-3.5 shrink-0 text-primary opacity-80" />
                <div className="flex flex-1 items-baseline justify-between gap-2 min-w-0">
                  <span className="text-xs text-muted-foreground truncate">{label}</span>
                  <span className="text-xs font-semibold text-foreground shrink-0">{value}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * ProfileActions — Sub-component for grouping action buttons (Social, Settings, Follow)
 */
interface ProfileActionsProps {
  isOwnProfile: boolean
  followStatus: boolean
  followMutation: any
  unfollowMutation: any
  socialEntries: { k: string; href: string; Icon: any }[]
  handleShareProfile: () => void
  handleCopyProfileLink: () => void
  handleReport: () => void
  copied: boolean
  navigate: any
  location: any
  t: (k: string) => string
}

function ProfileActions({
  isOwnProfile,
  followStatus,
  followMutation,
  unfollowMutation,
  socialEntries,
  handleShareProfile,
  handleCopyProfileLink,
  handleReport,
  copied,
  navigate,
  location,
  t,
}: ProfileActionsProps) {
  return (
    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-10 sm:w-10">
            <MoreVertical className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={handleShareProfile}>
            <Share2 className="mr-2 h-4 w-4" />
            {t('profile.shareProfile')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleCopyProfileLink}>
            {copied ? (
              <>
                <Check className="mr-2 h-4 w-4" />
                {t('profile.linkCopied')}
              </>
            ) : (
              <>
                <Copy className="mr-2 h-4 w-4" />
                {t('profile.copyLink')}
              </>
            )}
          </DropdownMenuItem>
          {!isOwnProfile && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleReport} className="text-destructive">
                <Flag className="mr-2 h-4 w-4" />
                {t('profile.report')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {socialEntries.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-10 sm:w-10">
              <Globe className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {socialEntries.map(({ k, href, Icon }) => (
              <DropdownMenuItem key={k} asChild>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center"
                >
                  <Icon className="mr-2 h-4 w-4" />
                  {k}
                </a>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {isOwnProfile ? (
        <Button
          size="sm"
          className="h-8 sm:h-10 px-2 sm:px-4 gap-2"
          onClick={() => navigate('/settings/profile', { state: { from: location.pathname } })}
        >
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline font-medium">{t('profile.settings')}</span>
        </Button>
      ) : (
        <Button
          size="sm"
          variant={followStatus ? 'ghost' : 'default'}
          className={cn(
            'h-8 sm:h-10 gap-2',
            followStatus ? 'w-8 sm:w-10 px-0' : 'px-3 sm:px-5'
          )}
          onClick={() => (followStatus ? unfollowMutation.mutate() : followMutation.mutate())}
          disabled={followMutation.isPending || unfollowMutation.isPending}
        >
          {followStatus ? (
            <UserMinus className="h-4 w-4 sm:h-5 sm:w-5" />
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline font-medium">{t('profile.subscribe')}</span>
            </>
          )}
        </Button>
      )}
    </div>
  )
}


export default function ProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { user: currentUser } = useAuthStore()
  const { toast } = useToast()
  const { t } = useTranslation()

  const handleRateLimitError = (error: unknown) => {
    if (error instanceof RateLimitError) {
      toast({
        title: t('common.rateLimitExceeded'),
        description: error.waitTime > 0
          ? (error.waitTime === 1 ? t('common.waitOneSecond') : t('common.waitSeconds', { seconds: error.waitTime }))
          : t('common.waitAMoment'),
        variant: 'destructive',
        dedupeKey: 'rate-limit',
      })
      return true
    }
    return false
  }

  const queryClient = useQueryClient()
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<'articles' | 'comments' | 'bookmarks'>('articles')
  const [avatarError, setAvatarError] = useState(false)
  const [coverError, setCoverError] = useState(false)

  const sidebarScrollRef = useRef<HTMLDivElement>(null)
  const [sidebarScrollFade, setSidebarScrollFade] = useState({ left: false, right: true })

  const updateSidebarScrollFade = useCallback(() => {
    const el = sidebarScrollRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const threshold = 8
    setSidebarScrollFade({
      left: scrollLeft > threshold,
      right: scrollLeft + clientWidth < scrollWidth - threshold,
    })
  }, [])

  useEffect(() => {
    const el = sidebarScrollRef.current
    if (!el) return
    updateSidebarScrollFade()
    const ro = new ResizeObserver(updateSidebarScrollFade)
    ro.observe(el)
    return () => ro.disconnect()
  }, [updateSidebarScrollFade])

  const routeProfileId = id || undefined
  const profileId = routeProfileId || currentUser?.uuid

  useEffect(() => {
    if (!routeProfileId && currentUser?.uuid) {
      navigate(`/profile/${currentUser.uuid}`, { replace: true })
    }
  }, [routeProfileId, currentUser, navigate])

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ['profile', profileId],
    queryFn: () => getUserProfile(profileId!),
    enabled: !!profileId,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  useDocumentTitle(profile?.user?.nickname || profile?.user?.username || t('accountSheet.profile'))

  const { level, xpIntoLevel, xpForLevel, streakDays, achievements, setStatsForAchievements } =
    useGamificationStore(
      (s) => ({
        level: s.level,
        xpIntoLevel: s.xpIntoLevel,
        xpForLevel: s.xpForLevel,
        streakDays: s.streakDays,
        achievements: s.achievements,
        recentActivity: s.recentActivity,
        setStatsForAchievements: s.setStatsForAchievements,
      }),
      shallow
    )

  const { details: profileDetails } = useProfileDetailsStore()
  const xpProgressPercent = xpForLevel > 0 ? Math.min(100, Math.round((xpIntoLevel / xpForLevel) * 100)) : 0
  const isOwnProfile =
    profile?.user.uuid === currentUser?.uuid ||
    (!profile && profileId && currentUser?.uuid && profileId === currentUser.uuid)

  const social: Partial<ProfileDetails['social']> = isOwnProfile ? (profileDetails?.social ?? {}) : {}
  const buildSocialHref = (k: string, v: string) => {
    const s = (v || '').trim()
    if (!s) return null
    if (s.startsWith('http://') || s.startsWith('https://')) return s
    switch (k) {
      case 'discord': return s.includes('discord.gg') ? 'https://' + s.replace(/^https?:\/\//, '') : null
      case 'telegram': return 'https://t.me/' + s.replace(/^@/, '')
      case 'twitter': return 'https://x.com/' + s.replace(/^@/, '')
      case 'github': return 'https://github.com/' + s.replace(/^(github\.com\/?|@)/, '')
      case 'vk': return 'https://vk.com/' + s.replace(/^vk\.com\/?/, '')
      case 'whatsapp': return 'https://wa.me/' + s.replace(/\D/g, '')
      default: return null
    }
  }

  const socialEntries = (['discord', 'telegram', 'twitter', 'github', 'vk', 'whatsapp'] as const)
    .map((k) => ({
      k,
      href: buildSocialHref(k, social[k] ?? ''),
      Icon: { discord: MessageCircle, telegram: Send, twitter: Twitter, github: Github, vk: Globe, whatsapp: MessageSquare }[k],
    }))
    .filter((x): x is typeof x & { href: string } => !!x.href)

  const rawAvatar = isOwnProfile
    ? profile?.user?.avatarUrl ?? (profile?.user as { avatar?: string })?.avatar ?? (profile?.user as { avatar_url?: string })?.avatar_url ?? (profile?.user as { photo_url?: string })?.photo_url ?? currentUser?.avatar ?? null
    : profile?.user?.avatarUrl ?? (profile?.user as { avatar?: string })?.avatar ?? (profile?.user as { avatar_url?: string })?.avatar_url ?? (profile?.user as { photo_url?: string })?.photo_url ?? null

  const rawCover = isOwnProfile
    ? profile?.user?.coverImageUrl ?? (profile?.user as { coverImage?: string })?.coverImage ?? (profile?.user as { cover_image?: string })?.cover_image ?? (profile?.user as { cover_url?: string })?.cover_url ?? (profile?.user as { banner_url?: string })?.banner_url ?? currentUser?.coverImage ?? null
    : profile?.user?.coverImageUrl ?? (profile?.user as { coverImage?: string })?.coverImage ?? (profile?.user as { cover_image?: string })?.cover_image ?? (profile?.user as { cover_url?: string })?.cover_url ?? (profile?.user as { banner_url?: string })?.banner_url ?? null

  const avatarSrc = avatarError ? null : normalizeR2Url(rawAvatar)
  const coverSrc = coverError ? null : normalizeR2Url(rawCover)
  const displayTag = profile?.user?.tag ?? (currentUser as { tag?: string })?.tag ?? null
  const displayUsername = isOwnProfile
    ? currentUser?.nickname ?? (currentUser as { username?: string })?.username ?? currentUser?.email?.split('@')[0] ?? 'User'
    : profile?.user.username || t('profile.unknownNickname')

  const displayLocation = isOwnProfile
    ? (profileDetails?.location ?? '').trim() || null
    : ((profile?.user as { location?: string })?.location ?? '').trim() || null
  const displayWebsiteRaw = isOwnProfile
    ? (profileDetails?.website ?? '').trim() || null
    : ((profile?.user as { website?: string })?.website ?? '').trim() || null
  const displayWebsite = displayWebsiteRaw || null
  const displayWebsiteHref = displayWebsite
    ? displayWebsite.startsWith('http://') || displayWebsite.startsWith('https://')
      ? displayWebsite
      : `https://${displayWebsite}`
    : '#'

  useEffect(() => {
    setAvatarError(false)
    setCoverError(false)
  }, [profile?.user?.uuid, profile?.user?.avatarUrl, profile?.user?.coverImageUrl])

  useEffect(() => {
    if (!profile || !isOwnProfile || !setStatsForAchievements) return
    setStatsForAchievements({
      publishedArticles: profile.stats?.publishedArticles ?? 0,
      totalComments: profile.stats?.totalComments ?? 0,
      bookmarksCount: profile.bookmarks?.length ?? 0,
    })
  }, [profile, isOwnProfile, setStatsForAchievements])

  const { data: followStatus } = useQuery({
    queryKey: ['follow-status', profileId, currentUser?.uuid],
    queryFn: () => (currentUser?.uuid && profileId && !isOwnProfile ? checkFollowStatus(profileId, currentUser.uuid) : null),
    enabled: !!currentUser?.uuid && !!profileId && !isOwnProfile,
  })

  const followMutation = useMutation({
    mutationFn: () => followUser(profileId!),
    onSuccess: () => {
      toast({ title: t('profile.followed'), description: t('profile.followedDescription') })
      queryClient.invalidateQueries({ queryKey: ['follow-status', profileId, currentUser?.uuid] })
    },
    onError: (err: unknown) => {
      if (handleRateLimitError(err)) return
      logger.error('Follow error:', err)
      toast({
        title: t('common.error'),
        description: (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || t('profile.followError'),
        variant: 'destructive',
      })
    },
  })

  const unfollowMutation = useMutation({
    mutationFn: () => unfollowUser(profileId!),
    onSuccess: () => {
      toast({ title: t('profile.unfollowed'), description: t('profile.unfollowedDescription') })
      queryClient.invalidateQueries({ queryKey: ['follow-status', profileId, currentUser?.uuid] })
    },
    onError: (err: unknown) => {
      if (handleRateLimitError(err)) return
      logger.error('Unfollow error:', err)
      toast({
        title: t('common.error'),
        description: (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || t('profile.unfollowError'),
        variant: 'destructive',
      })
    },
  })

  const handleCopyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/profile/${profileId}`)
      setCopied(true)
      toast({ title: t('profile.linkCopied'), description: t('profile.linkCopiedDescription') })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({ title: t('common.error'), description: t('profile.copyError'), variant: 'destructive' })
    }
  }

  const handleShareProfile = async () => {
    const shareData = {
      title: t('profile.shareTitle', { username: displayUsername }),
      text: t('profile.shareText', { username: displayUsername }),
      url: `${window.location.origin}/profile/${profileId}`,
    }
    try {
      if (navigator.share) await navigator.share(shareData)
      else await handleCopyProfileLink()
    } catch (err) {
      if ((err as Error).name !== 'AbortError') await handleCopyProfileLink()
    }
  }

  const handleReport = () => {
    toast({ title: t('profile.report'), description: t('profile.reportDescription') })
  }

  const comments = profile?.comments || []
  const bookmarks = profile?.bookmarks || []

  // Synthetic Activity Feed derived from actual contributions
  const activityFeed = [
    ...(profile?.articles || []).map(a => ({
      id: `art-${a.id}`,
      title: t('profile.publishedArticle', { title: a.title }) || `Published "${a.title}"`,
      timestamp: a.createdAt,
      icon: 'FileText',
      xp: 80
    })),
    ...(profile?.comments || []).map(c => ({
      id: `com-${c.id}`,
      title: t('profile.joinedDiscussion', { title: c.article.title }) || `Commented on "${c.article.title}"`,
      timestamp: c.createdAt,
      icon: 'MessageSquare',
      xp: 15
    }))
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5)

  const formatDate = (date: string) => {
    const d = new Date(date)
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${month}.${year}`
  }

  const normalizeRole = (v?: string | null) => {
    if (typeof v !== 'string' || !v.trim()) return undefined
    return v.trim().toLowerCase().replace(/[\s-]+/g, '_')
  }

  const rawRole = profile?.user.role ?? (currentUser as { role?: string })?.role
  const cleanId = (v?: string | null) => {
    if (!v) return ''
    try { return decodeURIComponent(v).split('?')[0].split('#')[0].trim() }
    catch { return v.split('?')[0].split('#')[0].trim() }
  }

  const normalizedUuid =
    cleanId(routeProfileId) || cleanId(profileId) || cleanId(profile?.user.uuid) ||
    cleanId(profile?.user.id?.toString()) || cleanId((currentUser as { uuid?: string })?.uuid) || ''

  const overrideRole = (() => {
    const c = normalizedUuid.toLowerCase()
    const fn = getRoleByUuid(normalizedUuid) || getRoleByUuid(c)
    if (fn) return normalizeRole(fn)
    const d = ROLE_BY_UUID[normalizedUuid] || ROLE_BY_UUID[c]
    if (d) return normalizeRole(d)
    if (Object.keys(ROLE_BY_UUID).map((k) => k.toLowerCase()).includes(c)) return 'owner'
    if (c === '018eeeb8-80d5-40c7-b8da-a9998d58679f') return 'owner'
    return undefined
  })()

  const roleValue = overrideRole ?? (normalizeRole(rawRole) && normalizeRole(rawRole) !== 'user' ? normalizeRole(rawRole) : undefined)
  const effectiveRole = overrideRole ?? roleValue




  const normalizeId = (x: unknown) => (x == null ? '' : String(x).toLowerCase())
  const ownerId = normalizeId(profile?.user?.uuid)
  const displayedArticles = (profile?.articles || []).filter((art) => {
    const aid = normalizeId((art as { author?: { uuid?: string; id?: string } })?.author?.uuid) ||
      normalizeId((art as { author?: { uuid?: string; id?: string } })?.author?.id) ||
      normalizeId((art as { author_id?: string })?.author_id)
    if (!ownerId || !aid) return true
    return aid === ownerId
  })



  const HeaderShell = ({ children }: { children: React.ReactNode }) => (
    <>
      <header className={HEADER_CLASS}>
        <div className={HEADER_INNER}>{children}</div>
      </header>
      <div className="h-14 sm:h-16 w-full shrink-0" aria-hidden="true" />
    </>
  )

  const pillsOptions: Array<{ value: 'articles' | 'comments' | 'bookmarks'; label: React.ReactNode }> = [
    {
      value: 'articles',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <NotebookPen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {t('profile.articlesTab')}
          {displayedArticles.length > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {displayedArticles.length}
            </Badge>
          )}
        </span>
      ),
    },
    {
      value: 'comments',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {t('profile.commentsTab')}
          {comments.length > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {comments.length}
            </Badge>
          )}
        </span>
      ),
    },
    {
      value: 'bookmarks',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <Bookmark className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {t('profile.bookmarksTab')}
          {bookmarks.length > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {bookmarks.length}
            </Badge>
          )}
        </span>
      ),
    },
  ]

  if (!profileId && !isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <HeaderShell>
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className={BACK_BTN} aria-label={t('common.back')}>
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <h1 className="truncate text-base font-semibold text-foreground">{t('profile.pageTitle')}</h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <ThemeToggle />
            <AccountSheet />
          </div>
        </HeaderShell>
        <main className="container px-4 py-24 text-center sm:px-6">
          <div className={cn(EMPTY_STATE, 'mx-auto max-w-md')}>
            <Users className="h-12 w-12 text-muted-foreground/40" />
            <h2 className="mt-3 text-xl font-bold">{t('profile.profileNotFound')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('profile.profileNotFoundDescription')}</p>
            <Button className="mt-4" onClick={() => navigate('/')}>{t('common.back')}</Button>
          </div>
        </main>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <HeaderShell>
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/forum')} className={BACK_BTN} aria-label={t('common.back')}>
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <h1 className="truncate text-base font-semibold text-foreground">
              {!isOwnProfile && displayUsername ? displayUsername : t('profile.pageTitle')}
            </h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <ThemeToggle />
            <AccountSheet />
          </div>
        </HeaderShell>
        <main id="main" className="container space-y-4 sm:space-y-6 lg:space-y-6 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
          <ProfileSkeleton />
        </main>
      </div>
    )
  }

  if (isError || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <HeaderShell>
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/forum')} className={BACK_BTN} aria-label={t('common.back')}>
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <ThemeToggle />
            <AccountSheet />
          </div>
        </HeaderShell>
        <main className="container px-4 py-24 text-center sm:px-6">
          <div className={cn(EMPTY_STATE, 'mx-auto max-w-md')}>
            <Users className="h-12 w-12 text-muted-foreground/40" />
            <h2 className="mt-3 text-xl font-bold">{t('profile.loadingError')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('profile.loadingErrorDescription')}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" onClick={() => navigate('/forum')}>{t('common.back')}</Button>
              <Button onClick={() => navigate('/')}>{t('common.back')}</Button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <HeaderShell>
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/forum')} className={BACK_BTN} aria-label={t('common.back')}>
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">{t('common.back')}</span>
          </Button>
          <h1 className="truncate text-base font-semibold text-foreground">
            {!isOwnProfile && displayUsername ? displayUsername : t('profile.pageTitle')}
          </h1>
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <ThemeToggle />
          <AccountSheet />
        </div>
      </HeaderShell>

      <main id="main" className="container space-y-4 sm:space-y-6 lg:space-y-6 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
        {/* Profile Hero — Option 2 (Unified Seamless Layout) */}
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border/60 bg-card shadow-sm transition-all duration-300">
          {/* 1. Banner Section (Flush Top) */}
          <div className="relative w-full aspect-[4/1] min-h-[5rem] sm:min-h-[7rem] overflow-hidden bg-surface-subtle0">
            {coverSrc && (
              <img
                src={coverSrc}
                alt=""
                className="h-full w-full object-cover"
                onError={() => setCoverError(true)}
              />
            )}
          </div>

          {/* 2. Info Section (Flush Bottom, integrated background) */}
          <div
            className="relative px-4 pb-5 pt-0"
            style={{ backgroundColor: 'color-mix(in srgb, hsl(var(--muted)) 6%, hsl(var(--background)))' }}
          >
            <div className="flex flex-row items-end gap-3 sm:gap-6 pt-2 sm:pt-3">
              {/* Avatar Container - Floating 50/50 over banner edge */}
              <div className="relative shrink-0 z-10 -mt-8 sm:-mt-12">
                <div
                  className="flex h-16 w-16 sm:h-24 sm:w-24 overflow-hidden bg-primary/10 ring-4 ring-background shadow-xl"
                  style={{ borderRadius: 'calc(var(--radius-lg) - 2px)' }}
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={displayUsername}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-110"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xl font-bold text-primary sm:text-3xl">
                      {(displayUsername || 'U').charAt(0)}
                    </div>
                  )}
                </div>
              </div>

              {/* Identity Block: Name, Tag, Badge + Actions in ONE horizontal row */}
              <div className="flex-1 min-w-0 flex items-end justify-between gap-3">
                <div className="flex flex-col gap-0.5 sm:gap-1 min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 flex-wrap min-w-0">
                    <h1 className="truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl md:text-3xl leading-tight">
                      {displayUsername}
                    </h1>
                    {effectiveRole && (
                      <Badge
                        variant="default"
                        className={cn(
                          "px-1.5 sm:px-2 flex items-center gap-1 sm:gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 border-none rounded-full",
                          "transition-all duration-300 shadow-sm text-[10px] sm:text-[11px] leading-none py-0.5 sm:py-1"
                        )}
                      >
                        {effectiveRole === 'owner' ? (
                          <ShieldCheck className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        ) : (
                          <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        )}
                        <span className="hidden sm:inline font-bold uppercase tracking-wider">
                          {t(`role.${effectiveRole}`)}
                        </span>
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs sm:text-sm">
                    <span className="font-medium text-muted-foreground transition-colors hover:text-primary">
                      @{displayTag || displayUsername.toLowerCase().replace(/\s+/g, '_')}
                    </span>
                    {displayLocation && (
                      <div className="flex items-center gap-1 text-muted-foreground/80">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{displayLocation}</span>
                      </div>
                    )}
                  </div>
                </div>
                {/* Action Buttons (Unified for all screens) */}
                <div className="flex items-center gap-1 sm:gap-2 shrink-0 self-end">
                  <ProfileActions
                    isOwnProfile={!!isOwnProfile}
                    followStatus={!!followStatus}
                    followMutation={followMutation}
                    unfollowMutation={unfollowMutation}
                    socialEntries={socialEntries}
                    handleShareProfile={handleShareProfile}
                    handleCopyProfileLink={handleCopyProfileLink}
                    handleReport={handleReport}
                    copied={copied}
                    navigate={navigate}
                    location={location}
                    t={t}
                  />
                </div>
              </div>
            </div>

            {profile?.user?.bio && (
              <div className="mt-4 border-l-2 border-primary/20 pl-4 py-1">
                <p className="text-sm sm:text-base text-foreground/80 leading-relaxed whitespace-pre-wrap break-words italic line-clamp-3">
                  {profile.user.bio}
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-muted-foreground/80">
              {displayWebsite && displayWebsiteHref !== '#' && (
                <a
                  href={displayWebsiteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-primary/80 hover:text-primary transition-colors hover:underline underline-offset-4"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span className="truncate max-w-[200px]">{displayWebsite}</span>
                </a>
              )}
              <span className="flex items-center gap-1.5 transition-colors hover:text-foreground">
                <Calendar className="h-3.5 w-3.5 text-primary/60" />
                {t('profile.memberSince', { date: formatDate(profile?.user?.memberSince || '') })}
              </span>
            </div>

            <div className="mt-5 pt-4 border-t border-border/40 flex items-center gap-6 text-sm">
              <div className="flex items-center gap-1.5 transition-colors hover:text-primary">
                <Users className="h-4 w-4 text-primary/60" />
                <span className="font-bold text-foreground">{profile?.stats?.followers ?? 0}</span>
                <span className="text-muted-foreground/80">{t('profile.followersLabel')}</span>
              </div>
              {isOwnProfile && (
                <div className="flex items-center gap-1.5 transition-colors hover:text-primary pl-4 border-l border-border/40">
                  <span className="font-bold text-foreground">{profile?.stats?.following ?? 0}</span>
                  <span className="text-muted-foreground/80">{t('profile.followingLabel')}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Grid: main content (left) | sidebar (right) */}
        <section className="flex flex-col gap-4 sm:gap-6 lg:grid lg:grid-cols-[1fr_300px] lg:gap-6 w-full max-w-full">
          {/* Main content — слева, на мобилке order-2 (после сайдбара) */}
          <div className="space-y-6 order-2 lg:order-1 min-w-0">
            {/* Pills + Tab content */}
            <div className="space-y-4 sm:space-y-6">

              <PillsGroup
                layoutId="profile-tabs-pill"
                align="start"
                value={activeTab}
                onChange={(v) => setActiveTab(v)}
                options={pillsOptions}
                className="mb-0 sm:mb-0"
                unselectedVariant="card"
              />


              <div className="min-h-[240px]">
                <AnimatePresence mode="wait">
                  {activeTab === 'articles' && (
                    <motion.div
                      key="articles"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.25, ease: [0.25, 0.4, 0.25, 1] }}
                      className="space-y-3"
                    >
                      {displayedArticles.length === 0 ? (
                        <div className={EMPTY_STATE}>
                          <NotebookPen className="h-12 w-12 text-muted-foreground/40" />
                          <p className="mt-3 text-sm font-medium text-muted-foreground">
                            {isOwnProfile ? t('profile.noArticlesOwn') : t('profile.noArticlesOther')}
                          </p>
                          {isOwnProfile && (
                            <Button className="mt-4 gap-2 h-11" onClick={() => navigate('/create')}>
                              <PenSquare className="h-4 w-4" />
                              {t('profile.createArticle')}
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {displayedArticles.slice(0, 12).map((art, idx) => (
                            <motion.div
                              key={art.id}
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.4) }}
                            >
                              <ArticleCard
                                article={art}
                                onArticleClick={(aid) => navigate(`/article/${aid}`)}
                                onTagClick={(tag) => navigate(`/forum?tag=${encodeURIComponent(tag)}`)}
                              />
                            </motion.div>
                          ))}
                          {displayedArticles.slice(12).map((art) => (
                            <ArticleCard
                              key={art.id}
                              article={art}
                              onArticleClick={(aid) => navigate(`/article/${aid}`)}
                              onTagClick={(tag) => navigate(`/forum?tag=${encodeURIComponent(tag)}`)}
                            />
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                  {activeTab === 'comments' && (
                    <motion.div
                      key="comments"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.25 }}
                    >
                      <CommentsTab comments={comments} onArticleClick={(id) => navigate(`/article/${id}`)} />
                    </motion.div>
                  )}
                  {activeTab === 'bookmarks' && (
                    <motion.div
                      key="bookmarks"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.25 }}
                    >
                      <BookmarksTab bookmarks={bookmarks} onArticleClick={(id) => navigate(`/article/${id}`)} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div >
          </div >

          {/* Sidebar — на мобилке order-1 (первым) с горизонтальной прокруткой, на десктопе справа */}
          < aside className="order-1 lg:order-2 min-w-0 max-w-full" >
            {/* Мобильная версия */}
            < div className="lg:hidden overflow-hidden" >
              <div className="relative">
                <div
                  ref={sidebarScrollRef}
                  onScroll={updateSidebarScrollFade}
                  className="flex h-[12rem] gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide"
                >
                  <div className="snap-start shrink-0 w-[280px] h-full">
                    <LevelCard
                      fillHeight
                      level={level}
                      xpProgress={xpProgressPercent}
                      xpCurrent={xpIntoLevel}
                      xpRequired={xpForLevel}
                      streak={streakDays}
                    />
                  </div>
                  {achievements.filter((a) => a.unlocked).length > 0 && (
                    <div className="snap-start shrink-0 w-[280px] h-full flex min-h-0 flex-col">
                      <AchievementsCard fillHeight achievements={achievements} />
                    </div>
                  )}
                  {isOwnProfile && activityFeed.length > 0 && (
                    <div className="snap-start shrink-0 w-[280px] h-full flex min-h-0 flex-col">
                      <ActivityFeedCard fillHeight activities={activityFeed} />
                    </div>
                  )}
                  <div className="snap-start shrink-0 w-[280px] h-full flex min-h-0 flex-col">
                    <StatsCard
                      fillHeight
                      articles={profile?.stats?.publishedArticles ?? 0}
                      likes={profile?.stats?.totalLikes ?? 0}
                      comments={profile?.stats?.totalComments ?? 0}
                    />
                  </div>
                </div>
                <div
                  className={cn(
                    'absolute right-0 top-0 bottom-2 w-12 pointer-events-none scroll-fade-right transition-opacity duration-300 z-20',
                    sidebarScrollFade.right ? 'opacity-100' : 'opacity-0'
                  )}
                  aria-hidden
                />
                <div
                  className={cn(
                    'absolute left-0 top-0 bottom-2 w-12 pointer-events-none scroll-fade-left transition-opacity duration-300 z-20',
                    sidebarScrollFade.left ? 'opacity-100' : 'opacity-0'
                  )}
                  aria-hidden
                />
              </div>
            </div >

            {/* Десктоп версия */}
            < div className="hidden lg:block space-y-3" >
              <LevelCard
                level={level}
                xpProgress={xpProgressPercent}
                xpCurrent={xpIntoLevel}
                xpRequired={xpForLevel}
                streak={streakDays}
              />
              <AchievementsCard achievements={achievements} />
              {activityFeed.length > 0 && (
                <ActivityFeedCard activities={activityFeed} />
              )}<StatsCard
                articles={profile?.stats?.publishedArticles ?? 0}
                likes={profile?.stats?.totalLikes ?? 0}
                comments={profile?.stats?.totalComments ?? 0}
              />
            </div >
          </aside >
        </section >
      </main >
    </div >
  )
}
