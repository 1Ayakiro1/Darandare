/**
 * ProfilePage — полный редизайн с нуля
 * Стиль: AuthPage, PricingPage, AchievementsPage, ForumLandingPage
 */

import { useEffect, useState, useRef, useMemo } from 'react'
import { motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useParams, useNavigate, useLocation, Link } from 'react-router'
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm'
import { getProfilePath, REALMS, isValidRealmSlug } from '@/lib/realms'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Calendar,
  Camera,
  GithubLogo,
  Globe,
  SquaresFour,
  MapPin,
  ChatCircle,
  DotsThree,
  NotePencil,
  PencilSimple,
  PaperPlaneTilt,
  Gear,
  Trophy,
  TwitterLogo,
  Users,
  Copy,
  Check,
  Flag,
  Share,
  Link as LinkIcon,
  UserPlus,
} from '@phosphor-icons/react'
import { useAuthStore } from '@/stores/authStore'
import { useProfileDetailsStore, type ProfileDetails } from '@/stores/profileDetailsStore'
import {
  getProfileHeader,
  getProfileUnifiedComments,
} from '@/api/profile'
import {
  useProfileBlogs,
  useProfileDiscussions,
} from '@/hooks/useUserProfile'
import { useProfileArticles } from '@/hooks/useUserArticles'
import { getBookmarksCount } from '@/api/bookmarks'
import { followUser, unfollowUser, checkFollowStatus } from '@/api/follow'
import { logger } from '@/lib/logger'
import { Button } from '@/components/ui/button'
import { CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArticleCard } from '@/components/ArticleCard'
import { BlogCard } from '@/components/community/BlogCard'
import { DiscussionCard } from '@/components/community/DiscussionCard'
import { PillsGroup } from '@/components/ui/pills-group'
import { ScrollableWithVerticalFade } from '@/components/ScrollableWithVerticalFade'
import { ReportDialog } from '@/components/ReportDialog'
import { useGamificationStore } from '@/stores/gamificationStore'
import { useShallow } from 'zustand/react/shallow'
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
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { TABLET_BREAKPOINT, EDITOR_MOBILE_BREAKPOINT } from '@/lib/constants'
import { useAppShell } from '@/components/app-shell/AppShellContext'
import { getRoleByUuid } from '@/config/admins'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { getSafeHrefUrl, getSafeRelativePath } from '@/lib/url-utils'
import { isValidUuid } from '@/lib/uuid'
import { ProfileSkeleton } from '@/components/profile/ProfileSkeleton'
import { LevelCard } from '@/components/profile/LevelCard'
import { ProfileStatsCard } from '@/components/profile/ProfileStatsCard'
import { BannerSettingsModal } from '@/components/profile/BannerSettingsModal'
import { updateUserProfile } from '@/api/profile'
import { supabase } from '@/lib/supabase'

/** Parallax: small max translate so scale compensation is barely visible (only fills the gap). */
const PARALLAX_DISTANCE = 0.08
const PARALLAX_MAX_OFFSET_FRACTION = 0.30
/** Scale only to cover gap: 1 + 2*offset — ~1.1 so zoom is almost imperceptible. */
const PARALLAX_SCALE_MAX = 1 + 2 * PARALLAX_MAX_OFFSET_FRACTION

const CARD_BASE =
  'rounded-[var(--radius-lg)] border-2 border-border/50 transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 hover:bg-surface-hover'
const SIDEBAR_CARD = 'rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm'
const EMPTY_STATE =
  'flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border/60 bg-surface-subtle py-16 px-4'

function AchievementsCard({ achievements, fillHeight }: { achievements: Array<{ id: string; title: string; unlocked: boolean }>; fillHeight?: boolean }) {
  const { t } = useTranslation()
  const unlockedList = achievements.filter((a) => a.unlocked)
  const unlocked = unlockedList.slice(0, 3)
  const extraCount = unlockedList.length > 3 ? unlockedList.length - 3 : 0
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
              {extraCount > 0 && (
                <p className="text-[10px] text-muted-foreground text-center pt-1">
                  {t('profile.moreAchievements', { count: extraCount })}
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
            {extraCount > 0 && (
              <p className="text-[10px] text-muted-foreground text-center pt-1">
                {t('profile.moreAchievements', { count: extraCount })}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

type ProfileTab = 'articles' | 'posts' | 'discussions' | 'comments'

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
        <ChatCircle size={48} className="text-muted-foreground/40" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">{t('profile.noComments')}</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {comments.map((c) => (
        <article
          key={`${c.targetType}-${c.id}`}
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
        </article>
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

export default function ProfilePage() {
  const { id, realm: realmSlug } = useParams<{ id: string; realm?: string }>()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const realmId = useRealmId()
  const location = useLocation()
  const currentUser = useAuthStore((s) => s.user)
  const { t } = useTranslation()
  const { setPageTitle, setRightPanelContent, setRightPanelOpen } = useAppShell()
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)
  const isNarrowMobile = useMediaQuery(EDITOR_MOBILE_BREAKPOINT)
  const handleRateLimitError = useRateLimitHandler()
  const shouldReduceMotion = useReducedMotion()

  const queryClient = useQueryClient()
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<ProfileTab>('articles')
  const [avatarError, setAvatarError] = useState(false)
  const [coverError, setCoverError] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [bannerSettingsOpen, setBannerSettingsOpen] = useState(false)
  const [isBannerSaving, setIsBannerSaving] = useState(false)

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
  const profileIdValid = isValidUuid(profileId)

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
    enabled: !!profileId && profileIdValid,
    refetchOnMount: true, // Обновляем при монтировании для получения свежих данных
    refetchOnWindowFocus: true,
    staleTime: 30 * 1000, // Уменьшаем время жизни кэша до 30 секунд
    gcTime: 10 * 60 * 1000,
  })

  // Используем новый оптимизированный хук для статей
  const { data: tabArticles, isLoading: loadingArticles } = useProfileArticles(profileId, realmId ?? undefined, 50, 0)

  // Используем новые хуки для блогов и обсуждений
  const { data: tabBlogs, isLoading: loadingBlogs } = useProfileBlogs(profileId, realmId ?? undefined, 50, 0)
  const { data: tabDiscussions, isLoading: loadingDiscussions } = useProfileDiscussions(profileId, realmId ?? undefined, 50, 0)

  const { data: tabComments, isLoading: loadingComments } = useQuery({
    queryKey: ['profile-comments', profileId, realmId ?? ''],
    queryFn: () => getProfileUnifiedComments({ userId: profileId!, realmId: realmId ?? undefined }),
    enabled: !!profileId && profileIdValid && activeTab === 'comments',
    staleTime: 2 * 60 * 1000,
  })

  useDocumentTitle(profile?.user?.username || t('accountSheet.profile'))

  const { level, xpIntoLevel, xpForLevel, streakDays, achievements, recentActivity, setStatsForAchievements } =
    useGamificationStore(
      useShallow((s) => ({
        level: s.level,
        xpIntoLevel: s.xpIntoLevel,
        xpForLevel: s.xpForLevel,
        streakDays: s.streakDays,
        achievements: s.achievements,
        recentActivity: s.recentActivity,
        setStatsForAchievements: s.setStatsForAchievements,
      }))
    )

  const { details: profileDetails } = useProfileDetailsStore()
  const xpProgressPercent = xpForLevel > 0 ? Math.min(100, Math.round((xpIntoLevel / xpForLevel) * 100)) : 0
  const isOwnProfile =
    profile?.user.uuid === currentUser?.uuid ||
    (!profile && profileId && currentUser?.uuid && profileId === currentUser.uuid)

  const hasVoyagerBadge = Boolean(profile?.user?.hasActiveSubscription)

  const { data: bookmarksCountFromQuery } = useQuery({
    queryKey: ['bookmarks', 'count'],
    queryFn: getBookmarksCount,
    enabled: Boolean(profileId && profileIdValid && isOwnProfile),
    staleTime: 2 * 60 * 1000,
  })

  const social: Partial<ProfileDetails['social']> = isOwnProfile ? (profileDetails?.social ?? {}) : {}

  const socialEntries = useMemo(() => {
    const buildSocialHref = (k: string, v: string): string | null => {
      const s = (v || '').trim()
      if (!s) return null
      let url: string
      if (s.startsWith('http://') || s.startsWith('https://')) {
        url = s
      } else {
        switch (k) {
          case 'discord': url = s.includes('discord.gg') ? 'https://' + s.replace(/^https?:\/\//, '') : ''; break
          case 'telegram': url = 'https://t.me/' + s.replace(/^@/, ''); break
          case 'twitter': url = 'https://x.com/' + s.replace(/^@/, ''); break
          case 'github': url = 'https://github.com/' + s.replace(/^(github\.com\/?|@)/, ''); break
          case 'vk': url = 'https://vk.com/' + s.replace(/^vk\.com\/?/, ''); break
          case 'whatsapp': url = 'https://wa.me/' + s.replace(/\D/g, ''); break
          default: return null
        }
      }
      return getSafeHrefUrl(url) ?? null
    }

    return (['discord', 'telegram', 'twitter', 'github', 'vk', 'whatsapp'] as const)
      .map((k) => ({
        k,
        href: buildSocialHref(k, social[k] ?? ''),
        Icon: { discord: ChatCircle, telegram: PaperPlaneTilt, twitter: TwitterLogo, github: GithubLogo, vk: Globe, whatsapp: ChatCircle }[k],
      }))
      .filter((x): x is typeof x & { href: string } => !!x.href)
  }, [social])

  const u = profile?.user
  const rawAvatar = isOwnProfile
    ? u?.avatarUrl ?? currentUser?.avatar ?? null
    : u?.avatarUrl ?? null

  const rawCover = isOwnProfile
    ? u?.coverImageUrl ?? u?.coverImage ?? u?.cover_image ?? u?.cover_url ?? u?.banner_url ?? currentUser?.coverImage ?? null
    : u?.coverImageUrl ?? u?.coverImage ?? u?.cover_image ?? u?.cover_url ?? u?.banner_url ?? null

  const avatarSrc = avatarError ? null : normalizeR2Url(rawAvatar)
  const coverSrc = coverError ? null : normalizeR2Url(rawCover)
  const displayTag = profile?.user?.tag ?? (currentUser as { tag?: string })?.tag ?? null
  const displayUsername = isOwnProfile
    ? currentUser?.username ?? currentUser?.email?.split('@')[0] ?? 'User'
    : profile?.user.username || t('profile.unknownNickname')

  useEffect(() => {
    if (!profile) return
    setPageTitle(displayUsername)
    return () => setPageTitle(null)
  }, [profile, displayUsername, setPageTitle])

  const displayLocation = isOwnProfile
    ? (profileDetails?.location ?? '').trim() || null
    : (profile?.user?.location ?? '').trim() || null
  const displayWebsiteRaw = isOwnProfile
    ? (profileDetails?.website ?? '').trim() || null
    : (profile?.user?.website ?? '').trim() || null
  const displayWebsite = displayWebsiteRaw || null
  const displayWebsiteHref = displayWebsite
    ? getSafeHrefUrl(displayWebsite.startsWith('http://') || displayWebsite.startsWith('https://') ? displayWebsite : `https://${displayWebsite}`) ?? '#'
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
      bookmarksCount: bookmarksCountFromQuery ?? 0,
    })
  }, [profile, isOwnProfile, setStatsForAchievements, bookmarksCountFromQuery])

  const { data: followStatus } = useQuery({
    queryKey: ['follow-status', profileId, currentUser?.uuid],
    queryFn: () => (currentUser?.uuid && profileId && !isOwnProfile ? checkFollowStatus(profileId, currentUser.uuid) : null),
    enabled: !!currentUser?.uuid && !!profileId && profileIdValid && !isOwnProfile,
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
  const displayedArticlesFromTab = tabArticles ?? []
  const displayedBlogs = tabBlogs ?? []
  const displayedDiscussions = tabDiscussions ?? []
  
  // Счетчик блогов на основе полученных данных
  const blogsCount = Array.isArray(tabBlogs) ? tabBlogs.length : 0
  
  const isLoadingTab =
    (activeTab === 'articles' && loadingArticles) ||
    (activeTab === 'posts' && loadingBlogs) ||
    (activeTab === 'discussions' && loadingDiscussions) ||
    (activeTab === 'comments' && loadingComments)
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

  const rightPanelContent = useMemo(() => {
    if (!profile) return null
    const currentSlug = realmSlug && isValidRealmSlug(realmSlug) ? realmSlug : null
    const otherRealms = REALMS.filter((r) => r.slug !== currentSlug)
    const viewedProfileId = String(profile.user?.uuid ?? profile.user?.id ?? '')
    return (
      <div className="space-y-3 p-3 pt-4">
        <LevelCard level={level} xpProgress={xpProgressPercent} xpCurrent={xpIntoLevel} xpRequired={xpForLevel} streak={streakDays} />
        <AchievementsCard achievements={achievements} />
        {isOwnProfile && activityFeed.length > 0 && <ActivityFeedCard activities={activityFeed} />}
        <ProfileStatsCard
          articles={profile.stats.publishedArticles}
          likes={profile.stats.totalLikes}
          comments={profile.stats.totalComments}
        />
        {/* Отладочная информация */}
        {process.env.NODE_ENV === 'development' && (
          <div className="text-xs text-muted-foreground p-2 bg-muted/50 rounded">
            Debug: publishedArticles={profile.stats.publishedArticles}, 
            totalLikes={profile.stats.totalLikes}, 
            totalComments={profile.stats.totalComments}
          </div>
        )}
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
    t,
  ])

  useEffect(() => {
    setRightPanelContent(rightPanelContent)
    if (rightPanelContent) setRightPanelOpen(!isMobile)
    return () => {
      setRightPanelContent(null)
      setRightPanelOpen(false)
    }
  }, [rightPanelContent, isMobile, setRightPanelContent, setRightPanelOpen])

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

  const rawRole = profile?.user.role ?? currentUser?.role
  const cleanId = (v?: string | null) => {
    if (!v) return ''
    try { return decodeURIComponent(v).split('?')[0].split('#')[0].trim() }
    catch { return v.split('?')[0].split('#')[0].trim() }
  }

  const normalizedUuid =
    cleanId(routeProfileId) || cleanId(profileId) || cleanId(profile?.user.uuid) ||
    cleanId(profile?.user.id?.toString()) || cleanId((currentUser as { uuid?: string })?.uuid) || ''

  const overrideRole = (() => {
    const r = getRoleByUuid(normalizedUuid) || getRoleByUuid(normalizedUuid.toLowerCase())
    return r ? normalizeRole(r) : undefined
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
    manager: { bg: 'bg-emerald-500', label: t('roles.manager') },
    editor: { bg: 'bg-amber-500', label: t('roles.editor') },
    writer: { bg: 'bg-pink-500', label: t('roles.writer') },
    designer: { bg: 'bg-indigo-500', label: t('roles.designer') },
    tester: { bg: 'bg-lime-500', label: t('roles.tester') },
    support: { bg: 'bg-cyan-500', label: t('roles.support') },
  }

  const roleStyle = effectiveRole && effectiveRole !== 'user' ? (roleStyles[effectiveRole] ?? { bg: 'bg-muted-foreground', label: effectiveRole }) : null

  const displayedArticles = activeTab === 'articles' ? (Array.isArray(displayedArticlesFromTab) ? displayedArticlesFromTab : []) : []

  const stats = profile?.stats
  const articlesCount = stats?.publishedArticles ?? 0
  const postsCount = stats?.postsCount ?? 0
  const discussionsCount = stats?.discussionsCount ?? 0
  const commentsCount = stats?.totalComments ?? 0

  // Отладочное логирование для счетчиков
  console.log('[ProfilePage] Counters:', { 
    articlesCount, 
    blogsCount, 
    postsCount, 
    discussionsCount,
    tabBlogs: Array.isArray(tabBlogs) ? tabBlogs.length : 'not array',
    tabBlogsData: tabBlogs
  });

  const pillsOptions: Array<{ value: ProfileTab; label: React.ReactNode }> = [
    {
      value: 'articles',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <NotePencil size={14} className="sm:w-4 sm:h-4" />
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
          <SquaresFour size={14} className="sm:w-4 sm:h-4" />
          {t('profile.postsTab')}
          {blogsCount > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {blogsCount}
            </Badge>
          )}
        </span>
      ),
    },
    {
      value: 'discussions',
      label: (
        <span className="inline-flex items-center gap-1.5 sm:gap-2">
          <ChatCircle size={14} className="sm:w-4 sm:h-4" />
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
          <ChatCircle size={14} className="sm:w-4 sm:h-4" />
          {t('profile.commentsTab')}
          {commentsCount > 0 && (
            <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5 h-4 sm:h-5">
              {commentsCount}
            </Badge>
          )}
        </span>
      ),
    },
  ]

  if ((!profileId || !profileIdValid) && !isLoading) {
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
            className="relative z-0 w-full min-h-0 aspect-[4/1] min-h-[5rem] sm:min-h-[7rem] overflow-clip group/banner"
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
            {isOwnProfile && (
              <Button
                variant="outline"
                size="icon"
                className="absolute top-2 right-2 h-8 w-8 rounded-[var(--radius-sm)] bg-background/80 backdrop-blur-sm border-border/50 sm:opacity-0 sm:group-hover/banner:opacity-100 transition-opacity hover:bg-background z-20"
                onClick={() => setBannerSettingsOpen(true)}
                aria-label={t('settings.profile.changeCover') || 'Change cover'}
              >
                <Camera size={14} />
              </Button>
            )}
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
                <div className="flex h-full w-full items-center justify-center bg-primary/5 text-2xl font-bold text-primary sm:text-3xl">
                  {(displayUsername || 'U').charAt(0)}
                </div>
              )}
            </div>
            <div className="flex flex-1 min-w-0" />
            <div className="flex flex-shrink-0 flex-row flex-nowrap items-center gap-1.5 sm:gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant={isNarrowMobile ? 'ghost' : 'outline'}
                      size="icon"
                      className="h-9 min-h-9 w-9 min-w-9 sm:h-10 sm:min-h-10 sm:w-10 sm:min-w-10 md:h-11 md:min-h-[44px] md:w-11 md:min-w-[44px] rounded-[var(--radius-sm)] focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={t('profile.additionalActions')}
                    >
                      <DotsThree size={isNarrowMobile ? 20 : 16} weight="bold" className="sm:w-4 sm:h-4 md:w-5 md:h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onClick={handleShareProfile}>
                      <Share size={16} className="mr-2" />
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
                        <Globe size={isNarrowMobile ? 20 : 16} weight="bold" className="sm:h-4 sm:w-4 md:h-5 md:w-5" />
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
                    variant={isNarrowMobile ? 'ghost' : 'outline'}
                    size={isNarrowMobile ? 'icon' : 'sm'}
                    className="h-9 min-h-9 w-9 min-w-9 rounded-[var(--radius-sm)] sm:h-10 sm:min-h-10 sm:min-w-0 sm:w-auto sm:px-3 md:h-11 md:min-h-[44px] md:px-4 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => navigate(`${communityBase}/settings/profile`, { state: { from: location.pathname } })}
                    aria-label={t('profile.settings')}
                  >
                    <Gear size={isNarrowMobile ? 20 : 16} weight="bold" className="shrink-0 sm:mr-2" />
                    <span className="hidden sm:inline">{t('profile.settings')}</span>
                  </Button>
                ) : isNarrowMobile ? (
                  <Button
                    variant={followStatus ? 'ghost' : 'default'}
                    size="icon"
                    className="h-9 min-h-9 w-9 min-w-9 rounded-[var(--radius-sm)] focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => (followStatus ? unfollowMutation.mutate() : followMutation.mutate())}
                    disabled={followMutation.isPending || unfollowMutation.isPending}
                    aria-label={followStatus ? t('profile.unsubscribe') : t('profile.subscribe')}
                  >
                    <UserPlus size={20} weight={followStatus ? 'fill' : 'bold'} />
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
                {hasVoyagerBadge && (
                  <Badge
                    className="shrink-0 text-xs bg-primary text-primary-foreground border-0"
                    title={t('pricing.statusCard.title')}
                  >
                    {t('pricing.plans.voyager.name')}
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

            {(() => {
              const promoEnabled = Boolean(u?.promo_enabled)
              const promoTitle = (u as any)?.promo_title as string | null | undefined
              const promoDescription = (u as any)?.promo_description as string | null | undefined
              const promoLinkUrl = (u as any)?.promo_link_url as string | null | undefined
              const promoBannerUrl = (u as any)?.promo_banner_url as string | null | undefined

              if (!promoEnabled) return null
              if (!promoTitle && !promoDescription && !promoBannerUrl) return null

              const hrefRaw =
                promoLinkUrl && promoLinkUrl.trim()
                  ? promoLinkUrl.startsWith('http://') || promoLinkUrl.startsWith('https://')
                    ? promoLinkUrl
                    : `https://${promoLinkUrl}`
                  : null
              const href = hrefRaw ? getSafeHrefUrl(hrefRaw) : null
              const promoBannerSrc = promoBannerUrl ? normalizeR2Url(promoBannerUrl) : null

              const content = (
                <div className="mt-4 rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle overflow-hidden transition-all duration-200 hover:border-foreground/25 hover:bg-surface-hover/40">
                  {promoBannerSrc ? (
                    <div className="relative w-full aspect-[3/1] bg-muted">
                      <img
                        loading="lazy"
                        src={promoBannerSrc}
                        alt={promoTitle || ''}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="p-4">
                    {promoTitle ? (
                      <div className="text-sm font-semibold text-foreground line-clamp-1">{promoTitle}</div>
                    ) : null}
                    {promoDescription ? (
                      <div className="mt-1 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                        {promoDescription}
                      </div>
                    ) : null}
                    {href ? (
                      <div className="mt-3 text-xs font-medium text-primary">{t('profile.openLink', { defaultValue: 'Перейти' })}</div>
                    ) : null}
                  </div>
                </div>
              )

              if (!href) return content
              return (
                <a href={href} target="_blank" rel="noopener noreferrer" className="block">
                  {content}
                </a>
              )
            })()}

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
                  <LinkIcon size={14} className="shrink-0" aria-hidden />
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
                {activeTab === 'articles' && (
                  <div className="space-y-3">
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}>
                        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
                      </div>
                    ) : displayedArticles.length === 0 ? (
                      <div className={EMPTY_STATE}>
                        <NotePencil size={48} className="text-muted-foreground/40" />
                        <p className="mt-3 text-sm font-medium text-muted-foreground">
                          {isOwnProfile ? t('profile.noArticlesOwn') : t('profile.noArticlesOther')}
                        </p>
                        {isOwnProfile && (
                          <Button className="mt-4 gap-2 h-11" onClick={() => navigate(`${communityBase}/articles/create`)}>
                            <PencilSimple size={16} />
                            {t('profile.createArticle')}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {displayedArticles.map((art: any) => (
                          <ArticleCard
                            key={art.id}
                            article={art}
                            onArticleClick={(aid) => navigate(`${communityBase}/articles/${aid}`)}
                            onTagClick={(tag) => navigate(`${communityBase}/articles?tag=${encodeURIComponent(tag)}`)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'posts' && (
                  <div className="space-y-3">
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}><p className="text-sm text-muted-foreground">{t('common.loading')}</p></div>
                    ) : displayedBlogs.length === 0 ? (
                      <div className={EMPTY_STATE}>
                        <SquaresFour size={48} className="text-muted-foreground/40" />
                        <p className="mt-3 text-sm font-medium text-muted-foreground">
                          {isOwnProfile ? t('profile.noPostsOwn') : t('profile.noPostsOther')}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {displayedBlogs.map((blog: any) => (
                          <BlogCard key={blog.id} blog={blog} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'discussions' && (
                  <div className="space-y-3">
                    {isLoadingTab ? (
                      <div className={EMPTY_STATE}><p className="text-sm text-muted-foreground">{t('common.loading')}</p></div>
                    ) : displayedDiscussions.length === 0 ? (
                      <div className={EMPTY_STATE}>
                        <ChatCircle size={48} className="text-muted-foreground/40" />
                        <p className="mt-3 text-sm font-medium text-muted-foreground">
                          {isOwnProfile ? t('profile.noDiscussionsOwn') : t('profile.noDiscussionsOther')}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {displayedDiscussions.map((d: any) => (
                          <DiscussionCard key={d.id} discussion={d} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'comments' && (
                  <div>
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
                        onTargetClick={(path) => {
                          const safe = getSafeRelativePath(path)
                          if (safe) navigate(communityBase + safe)
                        }}
                      />
                    )}
                  </div>
                )}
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

  const handleBannerSave = async (coverUrl: string | null) => {
    setIsBannerSaving(true)
    try {
      let finalUrl: string | undefined = coverUrl ?? undefined
      if (coverUrl && coverUrl.startsWith('blob:')) {
        const resp = await fetch(coverUrl)
        const blob = await resp.blob()
        const file = new File([blob], `cover-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' })
        // Upload directly to Supabase Storage to avoid R2 CORS issues
        const userId = profile?.user.uuid || ''
        const filePath = `covers/${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${file.name.split('.').pop() || 'jpg'}`
        const { error: uploadError } = await supabase.storage
          .from('aetheris_banner')
          .upload(filePath, file, { cacheControl: '3600', upsert: false })
        if (uploadError) throw uploadError
        const { data: urlData } = supabase.storage.from('aetheris_banner').getPublicUrl(filePath)
        if (!urlData?.publicUrl) throw new Error('Failed to get public URL')
        finalUrl = urlData.publicUrl
      }
      await updateUserProfile({ coverImage: finalUrl }, realmId)
      await queryClient.invalidateQueries({ queryKey: ['profile', profileId] })
      setCoverError(false)
    } catch (e) {
      console.error('Failed to save banner', e)
      toast.error(t('settings.profile.imageProcessingFailed') || 'Failed to save banner')
    } finally {
      setIsBannerSaving(false)
    }
  }

  return (
    <>
      <main id="main" className={MAIN_CONTENT_CLASS}>{mainContent}</main>
      {reportDialog}
      {isOwnProfile && (
        <BannerSettingsModal
          open={bannerSettingsOpen}
          onOpenChange={setBannerSettingsOpen}
          currentCoverUrl={rawCover}
          onSave={handleBannerSave}
          isSaving={isBannerSaving}
          t={t}
        />
      )}
    </>
  )
}
