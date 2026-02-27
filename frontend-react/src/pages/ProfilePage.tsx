/**
 * ProfilePage — полный редизайн с нуля
 * Стиль: AuthPage, PricingPage, AchievementsPage, ForumLandingPage
 */

import { useEffect, useState, useRef, useMemo } from 'react'
import { motion, AnimatePresence, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useParams, useNavigate, useLocation, Link } from 'react-router'
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm'
import { getProfilePath, REALMS, isValidRealmSlug } from '@/lib/realms'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bookmark,
  Calendar,
  Github,
  Globe,
  LayoutGrid,
  Link2,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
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
import {
  getProfileHeader,
  getProfileArticles,
  getProfilePosts,
  getProfileDiscussions,
  getProfileUnifiedComments,
  getProfileBookmarks,
} from '@/api/profile'
import { followUser, unfollowUser, checkFollowStatus } from '@/api/follow'
import { logger } from '@/lib/logger'
import { Button } from '@/components/ui/button'
import { CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArticleCard } from '@/components/ArticleCard'
import { PostCard } from '@/components/community/PostCard'
import { DiscussionCard } from '@/components/community/DiscussionCard'
import { PillsGroup } from '@/components/ui/pills-group'
import { ScrollableWithVerticalFade } from '@/components/ScrollableWithVerticalFade'
import { ReportDialog } from '@/components/ReportDialog'
import { useGamificationStore } from '@/stores/gamificationStore'
import { useStoreWithEqualityFn } from 'zustand/traditional'
import { shallow } from 'zustand/shallow'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useAppShell } from '@/components/app-shell/AppShellContext'
import { getRoleByUuid, ROLE_BY_UUID } from '@/config/admins'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { ProfileSkeleton } from '@/components/profile/ProfileSkeleton'
import { LevelCard } from '@/components/profile/LevelCard'
import { ProfileStatsCard } from '@/components/profile/ProfileStatsCard'

/** Parallax: small max translate so scale compensation is barely visible (only fills the gap). */
const PARALLAX_DISTANCE = 0.08
const PARALLAX_MAX_OFFSET_FRACTION = 0.30
/** Scale only to cover gap: 1 + 2*offset — ~1.1 so zoom is almost imperceptible. */
const PARALLAX_SCALE_MAX = 1 + 2 * PARALLAX_MAX_OFFSET_FRACTION

const HEADER_CLASS =
  'fixed top-0 left-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out'
const HEADER_INNER =
  'container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6'
const CARD_BASE =
  'rounded-[var(--radius-lg)] border-2 border-border/50 transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 hover:bg-surface-hover'
const SIDEBAR_CARD = 'rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm'
const EMPTY_STATE =
  'flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border/60 bg-surface-subtle py-16 px-4'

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

type ProfileTab = 'articles' | 'posts' | 'discussions' | 'comments' | 'bookmarks'

function CommentsTab({
  comments,
  onTargetClick,
}: {
  comments: Array<{ id: string; text: string; createdAt: string; targetType: 'article' | 'post' | 'discussion'; targetTitle: string; targetPath: string }>
  onTargetClick: (path: string) => void
}) {
  const { t, language } = useTranslation()
  const targetLabelKey = (type: 'article' | 'post' | 'discussion') =>
    type === 'article' ? 'profile.commentTargetArticle' : type === 'post' ? 'profile.commentTargetPost' : 'profile.commentTargetDiscussion'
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
          key={`${c.targetType}-${c.id}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.4) }}
          className={cn(CARD_BASE, 'cursor-pointer')}
        >
          <CardContent className="p-4 sm:p-5">
            <button
              onClick={() => onTargetClick(c.targetPath)}
              className="text-left w-full group"
            >
              <span className="text-[10px] sm:text-xs uppercase tracking-wide text-muted-foreground">
                {t(targetLabelKey(c.targetType))}
              </span>
              <p className="text-sm font-semibold text-primary group-hover:underline line-clamp-2 mt-0.5">
                {c.targetTitle}
              </p>
            </button>
            <p className="mt-2 text-sm text-foreground/90 line-clamp-3">{c.text}</p>
            <p className="mt-2 text-[11px] text-muted-foreground">
              {new Date(c.createdAt).toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
                month: 'short',
                day: 'numeric',
              })}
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

const MAIN_CONTENT_CLASS = 'w-full min-w-0 space-y-4 sm:space-y-6 lg:space-y-6 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6'

interface ProfileRightPanelProps {
  avatarSrc: string | null
  displayUsername: string
  displayTag: string | null
  displayLocation: string | null
  displayWebsiteHref: string | null
  followers: number
  memberSinceLabel: string | null
  socialEntries: Array<{ k: string; href: string; Icon: React.ComponentType<{ className?: string }> }>
}
/** Legacy sidebar panel when outside AppShell; kept for reference. */
/* eslint-disable-next-line @typescript-eslint/no-unused-vars */
function ProfileRightPanel({
  avatarSrc,
  displayUsername,
  displayTag,
  displayLocation,
  displayWebsiteHref,
  followers,
  memberSinceLabel,
  socialEntries,
}: ProfileRightPanelProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-4 py-3">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 overflow-hidden rounded-[var(--radius-md)] bg-muted shrink-0">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={displayUsername}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-primary/10 text-sm font-semibold text-primary">
              {displayUsername.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {displayUsername}
          </p>
          {displayTag && (
            <p className="truncate text-xs text-muted-foreground">
              @{displayTag}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-muted-foreground">
        {displayLocation && (
          <div className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{displayLocation}</span>
          </div>
        )}
        {displayWebsiteHref && displayWebsiteHref !== '#' && (
          <div className="inline-flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <a
              href={displayWebsiteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate text-primary hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring"
            >
              {displayWebsiteHref.replace(/^https?:\/\//, '')}
            </a>
          </div>
        )}
        {memberSinceLabel && (
          <div className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{memberSinceLabel}</span>
          </div>
        )}
        <div className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            <span className="font-semibold text-foreground">{followers}</span>{' '}
            <span>{t('profile.followersLabel')}</span>
          </span>
        </div>
      </div>

      {socialEntries.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t('profile.socialNetworks')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {socialEntries.map(({ k, href, Icon }) => (
              <a
                key={k}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background px-2 py-1 text-[11px] text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="capitalize">{k}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProfilePage() {
  const { id, realm: realmSlug } = useParams<{ id: string; realm?: string }>()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const realmId = useRealmId()
  const location = useLocation()
  const currentUser = useAuthStore((s) => s.user)
  const { t } = useTranslation()
  const { setPageTitle, setRightPanelContent, setRightPanelOpen } = useAppShell()
  const handleRateLimitError = useRateLimitHandler()
  const shouldReduceMotion = useReducedMotion()

  const queryClient = useQueryClient()
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<ProfileTab>('articles')
  const [avatarError, setAvatarError] = useState(false)
  const [coverError, setCoverError] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  const bannerContainerRef = useRef<HTMLDivElement>(null)
  const bannerHeightPx = useRef(200)

  useEffect(() => {
    const el = bannerContainerRef.current
    if (!el) return
    const updateHeight = () => {
      bannerHeightPx.current = el.getBoundingClientRect().height
    }
    updateHeight()
    const ro = new ResizeObserver(updateHeight)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const routeProfileId = id || undefined
  const profileId = routeProfileId || currentUser?.uuid

  useEffect(() => {
    if (!routeProfileId && currentUser?.uuid) {
      const path = realmSlug
        ? `/${realmSlug}/profile/${currentUser.uuid}`
        : `/profile/${currentUser.uuid}`
      navigate(path, { replace: true })
    }
  }, [routeProfileId, currentUser, navigate, realmSlug])

  const scrollY = useMotionValue(0)

  useEffect(() => {
    const scrollContainer = document.getElementById('app-shell-scroll')
    if (!scrollContainer) return

    const handleScroll = () => {
      scrollY.set((scrollContainer as HTMLElement).scrollTop)
    }

    scrollContainer.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => scrollContainer.removeEventListener('scroll', handleScroll)
  }, [scrollY])

  const bannerY = useTransform(scrollY, (v) => {
    const maxOffset = PARALLAX_MAX_OFFSET_FRACTION * bannerHeightPx.current
    return Math.min(v * PARALLAX_DISTANCE, maxOffset)
  })

  const bannerScale = useTransform(scrollY, (v) => {
    const maxOffset = PARALLAX_MAX_OFFSET_FRACTION * bannerHeightPx.current
    const scrollAtMax = maxOffset / PARALLAX_DISTANCE
    const progress = scrollAtMax <= 0 ? 0 : Math.min(1, v / scrollAtMax)
    return 1 + (PARALLAX_SCALE_MAX - 1) * progress
  })

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ['profile', profileId, realmId ?? ''],
    queryFn: () => getProfileHeader(profileId!, realmId ?? undefined),
    enabled: !!profileId,
    refetchOnMount: false,
    refetchOnWindowFocus: true,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const { data: tabArticles, isLoading: loadingArticles } = useQuery({
    queryKey: ['profile-articles', profileId, realmId ?? ''],
    queryFn: () => getProfileArticles({ userId: profileId!, realmId: realmId ?? undefined }),
    enabled: !!profileId && activeTab === 'articles',
    staleTime: 2 * 60 * 1000,
  })
  const { data: tabPosts, isLoading: loadingPosts } = useQuery({
    queryKey: ['profile-posts', profileId, realmId ?? ''],
    queryFn: () => getProfilePosts({ userId: profileId!, realmId: realmId ?? undefined }),
    enabled: !!profileId && activeTab === 'posts',
    staleTime: 2 * 60 * 1000,
  })
  const { data: tabDiscussions, isLoading: loadingDiscussions } = useQuery({
    queryKey: ['profile-discussions', profileId, realmId ?? ''],
    queryFn: () => getProfileDiscussions({ userId: profileId!, realmId: realmId ?? undefined }),
    enabled: !!profileId && activeTab === 'discussions',
    staleTime: 2 * 60 * 1000,
  })
  const { data: tabComments, isLoading: loadingComments } = useQuery({
    queryKey: ['profile-comments', profileId, realmId ?? ''],
    queryFn: () => getProfileUnifiedComments({ userId: profileId!, realmId: realmId ?? undefined }),
    enabled: !!profileId && activeTab === 'comments',
    staleTime: 2 * 60 * 1000,
  })
  const { data: tabBookmarks, isLoading: loadingBookmarks } = useQuery({
    queryKey: ['profile-bookmarks', profileId, realmId ?? ''],
    queryFn: () => getProfileBookmarks({ userId: profileId!, realmId: realmId ?? undefined }),
    enabled: !!profileId && activeTab === 'bookmarks',
    staleTime: 2 * 60 * 1000,
  })

  useDocumentTitle(profile?.user?.nickname || profile?.user?.username || t('accountSheet.profile'))

  const { level, xpIntoLevel, xpForLevel, streakDays, achievements, recentActivity, setStatsForAchievements } =
    useStoreWithEqualityFn(
      useGamificationStore,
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

  const socialEntries = useMemo(() => {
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

    return (['discord', 'telegram', 'twitter', 'github', 'vk', 'whatsapp'] as const)
      .map((k) => ({
        k,
        href: buildSocialHref(k, social[k] ?? ''),
        Icon: { discord: MessageCircle, telegram: Send, twitter: Twitter, github: Github, vk: Globe, whatsapp: MessageSquare }[k],
      }))
      .filter((x): x is typeof x & { href: string } => !!x.href)
  }, [social])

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

  useEffect(() => {
    if (!profile) return
    setPageTitle(displayUsername)
    return () => setPageTitle(null)
  }, [profile, displayUsername, setPageTitle])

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
      bookmarksCount: profile.stats?.bookmarksCount ?? 0,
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
      toast.success(t('profile.followed'))
      queryClient.invalidateQueries({ queryKey: ['follow-status', profileId, currentUser?.uuid] })
    },
    onError: (err: unknown) => {
      if (handleRateLimitError(err)) return
      logger.error('Follow error:', err)
      toast.error(t('common.error'), {
        description: (err as { response?: { data?: { error?: { message?: string } } }})?.response?.data?.error?.message || t('profile.followError'),
      })
    },
  })

  const unfollowMutation = useMutation({
    mutationFn: () => unfollowUser(profileId!),
    onSuccess: () => {
      toast.success(t('profile.unfollowed'))
      queryClient.invalidateQueries({ queryKey: ['follow-status', profileId, currentUser?.uuid] })
    },
    onError: (err: unknown) => {
      if (handleRateLimitError(err)) return
      logger.error('Unfollow error:', err)
      toast.error(t('common.error'), {
        description: (err as { response?: { data?: { error?: { message?: string } } }})?.response?.data?.error?.message || t('profile.unfollowError'),
      })
    },
  })

  const profilePath = getProfilePath(
    realmSlug && isValidRealmSlug(realmSlug) ? realmSlug : null,
    profileId ?? ''
  )
  const profileFullUrl = typeof window !== 'undefined' ? `${window.location.origin}${profilePath}` : ''

  const handleCopyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(profileFullUrl || `${window.location.origin}/profile/${profileId}`)
      setCopied(true)
      toast.success(t('profile.linkCopied'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t('profile.copyError'))
    }
  }

  const handleShareProfile = async () => {
    const shareData = {
      title: t('profile.shareTitle', { username: displayUsername }),
      text: t('profile.shareText', { username: displayUsername }),
      url: profileFullUrl || `${window.location.origin}/profile/${profileId}`,
    }
    try {
      if (navigator.share) await navigator.share(shareData)
      else await handleCopyProfileLink()
    } catch (err) {
      if ((err as Error).name !== 'AbortError') await handleCopyProfileLink()
    }
  }

  const handleReport = () => {
    setReportOpen(true)
  }

  const comments = activeTab === 'comments' ? (tabComments ?? []) : []
  const bookmarks = activeTab === 'bookmarks' ? (tabBookmarks ?? []) : []
  const displayedArticlesFromTab = tabArticles ?? []
  const displayedPosts = tabPosts ?? []
  const displayedDiscussions = tabDiscussions ?? []
  const isLoadingTab =
    (activeTab === 'articles' && loadingArticles) ||
    (activeTab === 'posts' && loadingPosts) ||
    (activeTab === 'discussions' && loadingDiscussions) ||
    (activeTab === 'comments' && loadingComments) ||
    (activeTab === 'bookmarks' && loadingBookmarks)
  const activityFeed = useMemo(
    () =>
      isOwnProfile
        ? recentActivity.map((a) => ({
            id: a.id,
            title: a.label,
            timestamp: a.at,
            icon: 'Zap',
            xp: a.xp,
          }))
        : [],
    [recentActivity, isOwnProfile]
  )

  useEffect(() => {
    if (!profile) {
      setRightPanelContent(null)
      setRightPanelOpen(false)
      return
    }

    const currentSlug = realmSlug && isValidRealmSlug(realmSlug) ? realmSlug : null
    const otherRealms = REALMS.filter((r) => r.slug !== currentSlug)
    const viewedProfileId = String(profile?.user?.uuid ?? profile?.user?.id ?? '')

    setRightPanelContent(
      <div className="space-y-3 p-3 pt-4">
        <LevelCard level={level} xpProgress={xpProgressPercent} xpCurrent={xpIntoLevel} xpRequired={xpForLevel} streak={streakDays} />
        <AchievementsCard achievements={achievements} />
        {isOwnProfile && activityFeed.length > 0 && <ActivityFeedCard activities={activityFeed} />}
        <ProfileStatsCard
          articles={profile.stats.publishedArticles}
          likes={profile.stats.totalLikes}
          comments={profile.stats.totalComments}
        />
        {otherRealms.length > 0 && (
          <div className={cn(SIDEBAR_CARD)}>
            <div className="p-4">
              <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
                <span className="text-sm font-semibold text-foreground">{t('profile.otherRealms')}</span>
              </div>
              <ul className="space-y-1.5">
                {otherRealms.map((r) => (
                  <li key={r.slug}>
                    <Link
                      to={getProfilePath(r.slug, viewedProfileId)}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      {t('profile.otherRealmsIn', { realm: t(`realms.${r.slug}`) })}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {isOwnProfile && (
          <p className="text-[11px] text-muted-foreground px-1" role="note">
            {t('profile.customizePerRealmHint')}
          </p>
        )}
      </div>
    )

    return () => {
      setRightPanelContent(null)
      setRightPanelOpen(false)
    }
  }, [
    profile,
    realmSlug,
    level,
    xpProgressPercent,
    xpIntoLevel,
    xpForLevel,
    streakDays,
    achievements,
    activityFeed,
    isOwnProfile,
    setRightPanelContent,
    setRightPanelOpen,
    t,
  ])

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

  const displayedArticles = activeTab === 'articles' ? (displayedArticlesFromTab ?? []) : []

  const stats = profile?.stats
  const articlesCount = stats?.publishedArticles ?? 0
  const postsCount = stats?.postsCount ?? 0
  const discussionsCount = stats?.discussionsCount ?? 0
  const commentsCount = stats?.totalComments ?? 0
  const bookmarksCount = stats?.bookmarksCount ?? 0

  const pillsOptions: Array<{ value: ProfileTab; label: React.ReactNode }> = [
    {
      value: 'articles',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <NotebookPen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {t('profile.articlesTab')}
          {articlesCount > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {articlesCount}
            </Badge>
          )}
        </span>
      ),
    },
    {
      value: 'posts',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {t('profile.postsTab')}
          {postsCount > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {postsCount}
            </Badge>
          )}
        </span>
      ),
    },
    {
      value: 'discussions',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {t('profile.discussionsTab')}
          {discussionsCount > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {discussionsCount}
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
          {commentsCount > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {commentsCount}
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
          {bookmarksCount > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {bookmarksCount}
            </Badge>
          )}
        </span>
      ),
    },
  ]

  if (!profileId && !isLoading) {
    const emptyContent = (
      <div className={cn(EMPTY_STATE, 'mx-auto max-w-md')}>
        <Users className="h-12 w-12 text-muted-foreground/40" />
        <h2 className="mt-3 text-xl font-bold">{t('profile.profileNotFound')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('profile.profileNotFoundDescription')}</p>
        <Button className="mt-4" onClick={() => navigate('/')}>{t('common.back')}</Button>
      </div>
    )
    return (
      <main id="main" className={MAIN_CONTENT_CLASS}>
        <div className="px-4 py-24 text-center sm:px-6">{emptyContent}</div>
      </main>
    )
  }

  if (isLoading) {
    return (
      <main id="main" className={MAIN_CONTENT_CLASS}>
        <ProfileSkeleton />
      </main>
    )
  }

  if (isError || !profile) {
    const errorContent = (
      <div className={cn(EMPTY_STATE, 'mx-auto max-w-md')}>
        <Users className="h-12 w-12 text-muted-foreground/40" />
        <h2 className="mt-3 text-xl font-bold">{t('profile.loadingError')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('profile.loadingErrorDescription')}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" onClick={() => navigate(`${communityBase}/articles`)}>{t('common.back')}</Button>
          <Button onClick={() => navigate('/')}>{t('common.back')}</Button>
        </div>
      </div>
    )
    return (
      <main id="main" className={MAIN_CONTENT_CLASS}>
        <div className="px-4 py-24 text-center sm:px-6">{errorContent}</div>
      </main>
    )
  }

  const mainContent = (
    <>
        {/* Profile Hero — CSS Grid: banner row + overlap row (avatar+buttons) + content row. Refs: CSS-Tricks overlay grid, Snook.ca overlapping header, Twitter avatar -margin. */}
        <section
          className="grid overflow-hidden rounded-[var(--radius-md)]"
          style={{
            ['--profile-hero-bg' as string]: 'color-mix(in srgb, hsl(var(--muted)) 10%, hsl(var(--background)))',
            gridTemplateRows: 'auto minmax(2.5rem, auto) auto',
          }}
          aria-label={t('profile.pageTitle')}
        >
          {/* Row 1: баннер с parallax (scale 1, только translate); сдвиг ограничен, учёт prefers-reduced-motion */}
          <div
            ref={bannerContainerRef}
            className="relative z-0 w-full min-h-0 aspect-[4/1] min-h-[5rem] sm:min-h-[7rem] overflow-clip"
          >
            <div className="absolute inset-0 bg-surface-subtle0">
              {coverSrc ? (
                <motion.img
                  loading="lazy"
                  src={coverSrc}
                  alt=""
                  className="h-full w-full object-cover origin-center"
                  style={{
                    y: shouldReduceMotion ? 0 : bannerY,
                    scale: shouldReduceMotion ? 1 : bannerScale,
                  }}
                  onError={() => setCoverError(true)}
                />
              ) : null}
            </div>
          </div>

          {/* Row 2: зона перекрытия; аватар выше по z-index, чтобы не обрезался баннером */}
          <div className="relative z-10 flex flex-row flex-nowrap items-end justify-between gap-3 px-4 sm:gap-4 sm:px-4 bg-[var(--profile-hero-bg)] min-h-[2.5rem] sm:min-h-[3rem] md:min-h-[3.5rem]">
            <div
              className="relative z-10 flex h-20 w-20 shrink-0 sm:h-24 sm:w-24 md:h-28 md:w-28 overflow-hidden rounded-[var(--radius-lg)] border-4 bg-muted -mt-10 sm:-mt-12 md:-mt-14"
              style={{ borderColor: 'var(--profile-hero-bg)' }}
            >
              {avatarSrc ? (
                <img
                  loading="lazy"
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
            <div className="flex flex-1 min-w-0" />
            <div className="flex flex-shrink-0 flex-row flex-nowrap items-center gap-1.5 sm:gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-9 min-h-9 w-9 min-w-9 sm:h-10 sm:min-h-10 sm:w-10 sm:min-w-10 md:h-11 md:min-h-[44px] md:w-11 md:min-w-[44px] rounded-[var(--radius-sm)] focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={t('profile.additionalActions')}
                    >
                      <MoreHorizontal className="h-4 w-4 sm:h-4 sm:w-4 md:h-5 md:w-5" />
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
                        className="h-9 min-h-9 w-9 min-w-9 sm:h-10 sm:min-h-10 sm:w-10 sm:min-w-10 md:h-11 md:min-h-[44px] md:w-11 md:min-w-[44px] rounded-[var(--radius-sm)] focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={t('profile.socialNetworks')}
                      >
                        <Globe className="h-4 w-4 sm:h-4 sm:w-4 md:h-5 md:w-5" />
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
                    className="h-9 min-h-9 min-w-9 rounded-[var(--radius-sm)] p-0 sm:h-10 sm:min-h-10 sm:min-w-0 sm:px-3 md:h-11 md:min-h-[44px] md:px-4 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => navigate(`${communityBase}/settings/profile`, { state: { from: location.pathname } })}
                    aria-label={t('profile.settings')}
                  >
                    <Settings className="h-4 w-4 mr-0 sm:mr-2 shrink-0" />
                    <span className="hidden sm:inline">{t('profile.settings')}</span>
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant={followStatus ? 'outline' : 'default'}
                    className="h-9 min-h-9 rounded-[var(--radius-sm)] px-3 sm:h-10 sm:min-h-10 sm:px-3 md:h-11 md:min-h-[44px] md:px-4 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => (followStatus ? unfollowMutation.mutate() : followMutation.mutate())}
                    disabled={followMutation.isPending || unfollowMutation.isPending}
                  >
                    {followStatus ? t('profile.unsubscribe') : t('profile.subscribe')}
                  </Button>
                )}
              </div>
            </div>

          {/* Row 3: имя, handle, био, мета (одна обёртка для грида) */}
          <div className="px-4 pb-4 pt-4 bg-[var(--profile-hero-bg)] min-w-0">
            {/* Имя и handle под строкой аватар + кнопки */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold leading-tight text-foreground sm:text-xl truncate">
                  {displayUsername}
                </h1>
                {roleStyle && (
                  <Badge className="shrink-0 text-xs bg-primary text-primary-foreground border-0">
                    {roleStyle.label}
                  </Badge>
                )}
              </div>
              {displayTag && (
                <p className="mt-1 text-sm text-muted-foreground">@{displayTag}</p>
              )}
            </div>

            {profile.user.bio && (
              <div className="mt-4 max-w-[65ch] border-l-2 border-muted-foreground/25 pl-4">
                <p className="text-sm sm:text-base text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
                  {profile.user.bio}
                </p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {displayLocation && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {displayLocation}
                </span>
              )}
              {displayLocation && <span className="text-muted-foreground/50" aria-hidden>·</span>}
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
              {displayWebsite && displayWebsiteHref !== '#' && <span className="text-muted-foreground/50" aria-hidden>·</span>}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {t('profile.memberSince', { date: formatDate(profile.user.memberSince) })}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-4 text-sm">
              <span className="font-semibold text-foreground">
                <span className="text-base">
                  {profile.stats?.followers ?? 0}
                </span>{' '}
                <span className="font-normal text-muted-foreground">{t('profile.followersLabel')}</span>
              </span>
            </div>
          </div>
        </section>

        {/* Grid: main content (left) | sidebar (right) — табы слева, сайдбар справа */}
        <section className="flex flex-col gap-4 sm:gap-6 w-full max-w-full">
          {/* Main content — слева, на мобилке order-2 (после сайдбара) */}
          <div className="space-y-6 order-2 lg:order-1 min-w-0">
            {/* Pills + Tab content: отступ пиллы → контент = gap-4 sm:gap-6 (как между колонкой и сайдбаром) */}
            <div className="space-y-4 sm:space-y-6">
              <PillsGroup layoutId="profile-tabs-pill" align="start" value={activeTab} onChange={(v) => setActiveTab(v)} options={pillsOptions} className="mb-0 sm:mb-0" unselectedVariant="card" />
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
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}>
                        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
                      </div>
                    ) : displayedArticles.length === 0 ? (
                      <div className={EMPTY_STATE}>
                        <NotebookPen className="h-12 w-12 text-muted-foreground/40" />
                        <p className="mt-3 text-sm font-medium text-muted-foreground">
                          {isOwnProfile ? t('profile.noArticlesOwn') : t('profile.noArticlesOther')}
                        </p>
                        {isOwnProfile && (
                          <Button className="mt-4 gap-2 h-11" onClick={() => navigate(`${communityBase}/articles/create`)}>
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
                              onArticleClick={(aid) => navigate(`${communityBase}/articles/${aid}`)}
                              onTagClick={(tag) => navigate(`${communityBase}/articles?tag=${encodeURIComponent(tag)}`)}
                            />
                          </motion.div>
                        ))}
                        {displayedArticles.slice(12).map((art) => (
                            <ArticleCard
                              key={art.id}
                              article={art}
                              onArticleClick={(aid) => navigate(`${communityBase}/articles/${aid}`)}
                              onTagClick={(tag) => navigate(`${communityBase}/articles?tag=${encodeURIComponent(tag)}`)}
                            />
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
                {activeTab === 'posts' && (
                  <motion.div key="posts" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }} className="space-y-3">
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}><p className="text-sm text-muted-foreground">{t('common.loading')}</p></div>
                    ) : displayedPosts.length === 0 ? (
                      <div className={EMPTY_STATE}>
                        <LayoutGrid className="h-12 w-12 text-muted-foreground/40" />
                        <p className="mt-3 text-sm font-medium text-muted-foreground">
                          {isOwnProfile ? t('profile.noPostsOwn') : t('profile.noPostsOther')}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {displayedPosts.map((post, idx) => (
                          <motion.div key={post.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.4) }}>
                            <PostCard post={post} />
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
                {activeTab === 'discussions' && (
                  <motion.div key="discussions" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }} className="space-y-3">
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}><p className="text-sm text-muted-foreground">{t('common.loading')}</p></div>
                    ) : displayedDiscussions.length === 0 ? (
                      <div className={EMPTY_STATE}>
                        <MessageCircle className="h-12 w-12 text-muted-foreground/40" />
                        <p className="mt-3 text-sm font-medium text-muted-foreground">
                          {isOwnProfile ? t('profile.noDiscussionsOwn') : t('profile.noDiscussionsOther')}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {displayedDiscussions.map((d, idx) => (
                          <motion.div key={d.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.4) }}>
                            <DiscussionCard discussion={d} />
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
                {activeTab === 'comments' && (
                  <motion.div key="comments" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }}>
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}><p className="text-sm text-muted-foreground">{t('common.loading')}</p></div>
                    ) : (
                      <CommentsTab
                        comments={comments.map((c: { id: string; text: string; createdAt: string; targetType?: 'article' | 'post' | 'discussion'; targetTitle?: string; targetPath?: string; article?: { id: string; title: string } }) => ({
                          id: c.id,
                          text: c.text,
                          createdAt: c.createdAt,
                          targetType: c.targetType ?? 'article',
                          targetTitle: c.targetTitle ?? c.article?.title ?? '',
                          targetPath: c.targetPath ?? `/community/articles/${c.article?.id ?? ''}`,
                        }))}
                        onTargetClick={(path) => navigate(communityBase + path)}
                      />
                    )}
                  </motion.div>
                )}
                {activeTab === 'bookmarks' && (
                  <motion.div key="bookmarks" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }}>
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}><p className="text-sm text-muted-foreground">{t('common.loading')}</p></div>
                    ) : (
                      <BookmarksTab bookmarks={bookmarks} onArticleClick={(id) => navigate(`${communityBase}/articles/${id}`)} />
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
            </div>

          </div>

        </section>
    </>
  )

  const reportDialog = (
    <ReportDialog
      open={reportOpen}
      onOpenChange={setReportOpen}
      targetType="user"
      targetId={String(profile.user.uuid || profile.user.id)}
      targetLabel={profile.user.username || displayUsername}
    />
  )

  return (
    <>
      <main id="main" className={MAIN_CONTENT_CLASS}>{mainContent}</main>
      {reportDialog}
    </>
  )
}
