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
  ChevronRight,
  Flame,
  Github,
  Globe,
  Heart,
  Link2,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  NotebookPen,
  PenSquare,
  Send,
  Settings,
  Trophy,
  Twitter,
  Users,
  Copy,
  Check,
  Flag,
  Share2,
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
import { MOCK_PROFILE_CLANS } from '@/data/mockProfileClans'

const HEADER_CLASS =
  'sticky top-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out'
const HEADER_INNER =
  'container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6'
const BACK_BTN =
  'gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3'
const CARD_BASE =
  'rounded-[var(--radius-lg)] border-2 border-border/40 transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 hover:bg-muted/20'
const SIDEBAR_CARD = 'rounded-[var(--radius-lg)] border border-border/60 bg-muted/15 overflow-hidden shadow-sm'
const EMPTY_STATE =
  'flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border/60 bg-muted/5 py-16 px-4'

function ProfileSkeleton() {
  return (
    <div className="space-y-6 sm:space-y-8 animate-pulse">
      <section className="space-y-4">
        <div className="relative overflow-hidden rounded-[var(--radius-lg)] border border-border/60 bg-muted/5">
          <div className="aspect-[16/9] sm:aspect-[3/1] md:aspect-[21/8] w-full bg-muted/50" />
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/60 bg-muted/5 p-4 sm:p-5 md:p-6">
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
              className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-muted/15 overflow-hidden flex flex-col"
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
            <Flame className="h-4 w-4 shrink-0 text-orange-500" />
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
            <div key={a.id} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-muted/50">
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
            <div key={a.id} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-muted/50">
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
              <div key={a.id} className="rounded-[var(--radius-md)] px-2 py-2 hover:bg-muted/50">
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
              <div key={a.id} className="rounded-[var(--radius-md)] px-2 py-2 hover:bg-muted/50">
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
            <div key={label} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-muted/50">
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
            <div key={label} className="flex items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-left hover:bg-muted/50">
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
    staleTime: 0,
    gcTime: 0,
  })

  useDocumentTitle(profile?.user?.nickname || profile?.user?.username || t('accountSheet.profile'))

  const { level, xpIntoLevel, xpForLevel, streakDays, achievements, recentActivity, setStatsForAchievements } =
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
        description: (err as { response?: { data?: { error?: { message?: string } } }})?.response?.data?.error?.message || t('profile.followError'),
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
        description: (err as { response?: { data?: { error?: { message?: string } } }})?.response?.data?.error?.message || t('profile.unfollowError'),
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
  const activityFeed = isOwnProfile
    ? recentActivity.map((a) => ({ id: a.id, title: a.label, timestamp: a.at, icon: 'Zap', xp: a.xp }))
    : []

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

  const roleStyles: Record<string, { bg: string; label: string }> = {
    owner: { bg: 'bg-red-500', label: t('roles.owner') },
    main_admin: { bg: 'bg-orange-500', label: t('roles.main_admin') },
    admin: { bg: 'bg-yellow-400', label: t('roles.admin') },
    super_admin: { bg: 'bg-orange-500', label: t('roles.admin') },
    developer: { bg: 'bg-purple-500', label: t('roles.developer') },
    moderator: { bg: 'bg-sky-400', label: t('roles.moderator') },
    manager: { bg: 'bg-emerald-500', label: 'Manager' },
    editor: { bg: 'bg-amber-500', label: 'Editor' },
    writer: { bg: 'bg-pink-500', label: 'Writer' },
    designer: { bg: 'bg-indigo-500', label: 'Designer' },
    tester: { bg: 'bg-lime-500', label: 'Tester' },
    support: { bg: 'bg-cyan-500', label: 'Support' },
  }

  const roleStyle = effectiveRole && effectiveRole !== 'user' ? (roleStyles[effectiveRole] ?? { bg: 'bg-muted-foreground', label: effectiveRole }) : null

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
    <header className={HEADER_CLASS}>
      <div className={HEADER_INNER}>
        {children}
      </div>
    </header>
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
            <h1 className="truncate text-base font-semibold text-foreground">{t('profile.pageTitle')}</h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <ThemeToggle />
            <AccountSheet />
          </div>
        </HeaderShell>
        <main id="main" className="container space-y-6 sm:space-y-8 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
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
          <Separator orientation="vertical" className="hidden h-5 sm:block" />
          <h1 className="truncate text-base font-semibold text-foreground">{t('profile.pageTitle')}</h1>
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <ThemeToggle />
          <AccountSheet />
        </div>
      </HeaderShell>

      <main id="main" className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
        {/* Profile Hero — X.com style: banner, avatar overlapping banner, name, bio, details, actions */}
        <section
          className="overflow-hidden rounded-[var(--radius-lg)] border border-border/60 bg-muted/10"
          aria-label={t('profile.pageTitle')}
        >
          {/* Wrapper: banner 4:1 (как в настройках — 1600×400), avatar at bottom */}
          <div className="relative w-full aspect-[4/1] min-h-[5rem] sm:min-h-[7rem]">
            {/* Banner */}
            <div className="absolute inset-0 bg-muted/50">
              {coverSrc ? (
                <img
                  src={coverSrc}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={() => setCoverError(true)}
                />
              ) : null}
            </div>
            {/* Avatar — anchored to bottom of banner, overlaps into content below */}
            <div className="absolute left-4 bottom-0 z-10 translate-y-1/2">
              <div
                className="flex h-20 w-20 shrink-0 sm:h-24 sm:w-24 md:h-28 md:w-28 overflow-hidden rounded-[var(--radius-lg)] border-4"
                style={{
                  borderColor: 'color-mix(in srgb, hsl(var(--muted)) 10%, hsl(var(--background)))',
                }}
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={displayUsername}
                    className="h-full w-full object-cover"
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                <div className="flex h-full w-full items-center justify-center bg-primary/15 text-2xl font-bold text-primary sm:text-3xl">
                  {(displayUsername || 'U').charAt(0)}
                </div>
                )}
              </div>
            </div>
          </div>

          {/* Content area — padding-top: overlap (half avatar) + gap same as left-4 (1rem) */}
          <div className="px-4 pb-4 pt-14 sm:pt-16 md:pt-18">
            <div className="flex flex-row flex-nowrap items-start justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-bold text-foreground sm:text-xl truncate">{displayUsername}</h1>
                  {roleStyle && (
                    <Badge className="shrink-0 text-[10px] sm:text-xs bg-primary text-primary-foreground border-0">
                      {roleStyle.label}
                    </Badge>
                  )}
                </div>
                {displayTag && (
                  <p className="mt-0.5 text-sm text-muted-foreground">@{displayTag}</p>
                )}
              </div>
              <div className="flex flex-nowrap items-center gap-2 shrink-0">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 min-h-[44px] w-11 min-w-[44px] rounded-[var(--radius-sm)] focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={t('profile.additionalActions')}
                    >
                      <MoreVertical className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onClick={handleShareProfile}>
                      <Share2 className="mr-2 h-4 w-4" />
                      {t('profile.shareProfile')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleCopyProfileLink}>
                      {copied ? (
                        <><Check className="mr-2 h-4 w-4" />{t('profile.linkCopied')}</>
                      ) : (
                        <><Copy className="mr-2 h-4 w-4" />{t('profile.copyLink')}</>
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
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 min-h-[44px] w-11 min-w-[44px] rounded-[var(--radius-sm)] focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={t('profile.socialNetworks')}
                      >
                        <Globe className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      {socialEntries.map(({ k, href, Icon }) => (
                        <DropdownMenuItem key={k} asChild>
                          <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center">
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
                    className="min-h-[44px] min-w-[44px] rounded-[var(--radius-sm)] p-0 sm:min-w-0 sm:px-4 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => navigate('/settings/profile', { state: { from: location.pathname } })}
                    aria-label={t('profile.settings')}
                  >
                    <Settings className="h-4 w-4 mr-0 sm:mr-2 shrink-0" />
                    <span className="hidden sm:inline">{t('profile.settings')}</span>
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant={followStatus ? 'outline' : 'default'}
                    className="min-h-[44px] rounded-[var(--radius-sm)] px-4 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => (followStatus ? unfollowMutation.mutate() : followMutation.mutate())}
                    disabled={followMutation.isPending || unfollowMutation.isPending}
                  >
                    {followStatus ? t('profile.unsubscribe') : t('profile.subscribe')}
                  </Button>
                )}
              </div>
            </div>

            {profile.user.bio && (
              <p className="mt-3 text-sm text-foreground/90 whitespace-pre-wrap break-words">{profile.user.bio}</p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {displayLocation && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {displayLocation}
                </span>
              )}
              {displayWebsite && displayWebsiteHref !== '#' && (
                <a
                  href={displayWebsiteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-primary hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="truncate max-w-[180px] sm:max-w-[240px]">{displayWebsite}</span>
                </a>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {t('profile.memberSince', { date: formatDate(profile.user.memberSince) })}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-4 text-sm">
              <span className="font-semibold text-foreground">
                {profile.stats?.followers ?? 0}{' '}
                <span className="font-normal text-muted-foreground">{t('profile.followersLabel')}</span>
              </span>
            </div>
          </div>
        </section>

        {/* Grid: main content (left) | sidebar (right) — clans + tabs слева, сайдбар справа */}
        <section className="flex flex-col gap-4 sm:gap-6 lg:grid lg:grid-cols-[1fr_300px] lg:gap-6 w-full max-w-full">
          {/* Main content — слева, на мобилке order-2 (после сайдбара) */}
          <div className="space-y-6 order-2 lg:order-1 min-w-0">
            {/* Clans — cards with logo/banner, 1 col mobile / 2 sm+ */}
            <section className="space-y-4" aria-labelledby="profile-clans-heading">
              <h2 id="profile-clans-heading" className="text-base font-semibold text-foreground">
                {t('profile.clans')}
              </h2>
              {MOCK_PROFILE_CLANS.length > 0 ? (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                  {MOCK_PROFILE_CLANS.map((clan) => (
                    <li key={clan.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/explore?tab=clans&clan=${clan.id}`)}
                        className={cn(
                          CARD_BASE,
                          'flex w-full flex-row overflow-hidden p-0 text-left min-h-[44px]',
                          'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                        )}
                      >
                        <div className="relative h-20 w-20 shrink-0 bg-muted/50 sm:h-24 sm:w-24">
                          {clan.banner ? (
                            <img
                              src={clan.banner}
                              alt=""
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                          ) : null}
                          <div className="absolute inset-0 flex items-center justify-center">
                            {clan.logo ? (
                              <img
                                src={clan.logo}
                                alt=""
                                className="h-10 w-10 rounded-[var(--radius-md)] object-cover ring-2 ring-background/80 sm:h-12 sm:w-12"
                              />
                            ) : (
                              <Users className="h-8 w-8 text-muted-foreground/50 sm:h-10 sm:w-10" />
                            )}
                          </div>
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-3 pr-3 pl-3 sm:py-4 sm:pl-4 sm:pr-4">
                          <span className="font-semibold text-foreground">
                            {clan.name}
                            {clan.tag ? ` ${clan.tag}` : ''}
                          </span>
                          {clan.description && (
                            <p className="line-clamp-2 text-xs text-muted-foreground">{clan.description}</p>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {clan.totalMembers} {t('profile.clanMembers')}
                          </span>
                        </div>
                        <span className="flex shrink-0 items-center pr-3 text-muted-foreground sm:pr-4">
                          <ChevronRight className="h-4 w-4" aria-hidden />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className={cn(EMPTY_STATE, 'py-10')}>
                  <Users className="h-10 w-10 text-muted-foreground/40" aria-hidden />
                  <p className="mt-2 text-sm text-muted-foreground">{t('profile.clansEmpty')}</p>
                </div>
              )}
            </section>

            {/* Pills + Tab content */}
            <div className="space-y-4">
              <PillsGroup layoutId="profile-tabs-pill" align="start" value={activeTab} onChange={(v) => setActiveTab(v)} options={pillsOptions} />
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
                  <motion.div key="comments" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }}>
                    <CommentsTab comments={comments} onArticleClick={(id) => navigate(`/article/${id}`)} />
                  </motion.div>
                )}
                {activeTab === 'bookmarks' && (
                  <motion.div key="bookmarks" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }}>
                    <BookmarksTab bookmarks={bookmarks} onArticleClick={(id) => navigate(`/article/${id}`)} />
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
            </div>

          </div>

          {/* Sidebar — на мобилке order-1 (первым) с горизонтальной прокруткой, на десктопе справа */}
          <aside className="order-1 lg:order-2 min-w-0 max-w-full">
            {/* Мобильная версия: фиксированная высота = LevelCard, все карточки 100% */}
            <div className="lg:hidden overflow-hidden">
              <div className="relative">
                <div
                  ref={sidebarScrollRef}
                  onScroll={updateSidebarScrollFade}
                  className="flex h-[12rem] gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide"
                >
                  <div className="snap-start shrink-0 w-[280px] h-full">
                    <LevelCard fillHeight level={level} xpProgress={xpProgressPercent} xpCurrent={xpIntoLevel} xpRequired={xpForLevel} streak={streakDays} />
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
                      articles={profile.stats.publishedArticles}
                      likes={profile.stats.totalLikes}
                      comments={profile.stats.totalComments}
                    />
                  </div>
                </div>
                {/* Подсказка справа — z-20 выше вертикального fade в карточках */}
                <div
                  className={cn(
                    'absolute right-0 top-0 bottom-2 w-12 pointer-events-none scroll-fade-right transition-opacity duration-300 z-20',
                    sidebarScrollFade.right ? 'opacity-100' : 'opacity-0'
                  )}
                  aria-hidden
                />
                {/* Подсказка слева */}
                <div
                  className={cn(
                    'absolute left-0 top-0 bottom-2 w-12 pointer-events-none scroll-fade-left transition-opacity duration-300 z-20',
                    sidebarScrollFade.left ? 'opacity-100' : 'opacity-0'
                  )}
                  aria-hidden
                />
              </div>
            </div>

            {/* Десктоп версия */}
            <div className="hidden lg:block space-y-3">
              <LevelCard level={level} xpProgress={xpProgressPercent} xpCurrent={xpIntoLevel} xpRequired={xpForLevel} streak={streakDays} />
              <AchievementsCard achievements={achievements} />
              {isOwnProfile && activityFeed.length > 0 && <ActivityFeedCard activities={activityFeed} />}
              <StatsCard
                articles={profile.stats.publishedArticles}
                likes={profile.stats.totalLikes}
                comments={profile.stats.totalComments}
              />
            </div>
          </aside>
        </section>
      </main>
    </div>
  )
}
