import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  Award,
  Flame,
  Lock,
  Target,
  Trophy,
  PenSquare,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AccountSheet } from '@/components/AccountSheet'
import { useGamificationStore, type GamificationAchievement } from '@/stores/gamificationStore'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

const getAchievementMetadata = (id: GamificationAchievement['id']) => {
  if (id.startsWith('reach_level_')) {
    const level = parseInt(id.replace('reach_level_', ''), 10)
    let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
    if (level >= 25) rarity = 'legendary'
    else if (level >= 15) rarity = 'epic'
    else if (level >= 10) rarity = 'rare'
    return { category: 'level' as const, rarity, xpReward: level * 25 }
  }
  if (id.startsWith('streak_')) {
    const days = parseInt(id.replace('streak_', ''), 10)
    let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
    if (days >= 100) rarity = 'legendary'
    else if (days >= 30) rarity = 'epic'
    else if (days >= 7) rarity = 'rare'
    return { category: 'streak' as const, rarity, xpReward: days * 10 }
  }
  if (id.startsWith('publish_')) {
    const match = id.match(/publish_(\d+)_articles/)
    if (match) {
      const count = parseInt(match[1], 10)
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
      if (count >= 250) rarity = 'legendary'
      else if (count >= 100) rarity = 'epic'
      else if (count >= 25) rarity = 'rare'
      return { category: 'activity' as const, rarity, xpReward: count * 5 }
    }
    if (id === 'publish_first_article' || id === 'publish_5_articles') {
      return { category: 'activity' as const, rarity: 'common' as const, xpReward: id === 'publish_first_article' ? 50 : 25 }
    }
  }
  if (id.startsWith('comment_')) {
    const match = id.match(/comment_(\d+)_times/)
    if (match) {
      const count = parseInt(match[1], 10)
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
      if (count >= 250) rarity = 'legendary'
      else if (count >= 100) rarity = 'epic'
      else if (count >= 25) rarity = 'rare'
      return { category: 'social' as const, rarity, xpReward: count * 2 }
    }
    if (id === 'first_comment' || id === 'comment_5_times') return { category: 'social' as const, rarity: 'common' as const, xpReward: 10 }
  }
  if (id.startsWith('receive_')) {
    const match = id.match(/receive_(\d+)_reactions/)
    if (match) {
      const count = parseInt(match[1], 10)
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
      if (count >= 1000) rarity = 'legendary'
      else if (count >= 500) rarity = 'epic'
      else if (count >= 100) rarity = 'rare'
      return { category: 'social' as const, rarity, xpReward: count * 0.5 }
    }
    if (id === 'first_reaction' || id === 'receive_5_reactions' || id === 'receive_25_reactions') {
      return { category: 'social' as const, rarity: 'common' as const, xpReward: id === 'first_reaction' ? 5 : id === 'receive_5_reactions' ? 2.5 : 12.5 }
    }
  }
  if (id.startsWith('share_')) {
    const match = id.match(/share_(\d+)_articles/)
    if (match) {
      const count = parseInt(match[1], 10)
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
      if (count >= 50) rarity = 'epic'
      else if (count >= 25) rarity = 'rare'
      return { category: 'social' as const, rarity, xpReward: count * 3 }
    }
    if (id === 'share_first_article' || id === 'share_5_articles') return { category: 'social' as const, rarity: 'common' as const, xpReward: 15 }
  }
  if (id.startsWith('bookmark_')) {
    const match = id.match(/bookmark_(\d+)_articles/)
    if (match) {
      const count = parseInt(match[1], 10)
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
      if (count >= 100) rarity = 'epic'
      else if (count >= 50) rarity = 'rare'
      return { category: 'activity' as const, rarity, xpReward: count * 2 }
    }
    if (id === 'first_bookmark' || id === 'bookmark_5_articles') return { category: 'activity' as const, rarity: 'common' as const, xpReward: id === 'first_bookmark' ? 5 : 10 }
  }
  if (['complete_profile', 'update_avatar', 'update_bio', 'add_expertise_tags', 'join_community'].includes(id)) {
    return { category: 'milestone' as const, rarity: 'common' as const, xpReward: id === 'complete_profile' ? 50 : 25 }
  }
  if (id === 'early_adopter') return { category: 'milestone' as const, rarity: 'epic' as const, xpReward: 200 }
  if (['complete_daily_set', 'complete_weekly_set', 'complete_monthly_set'].includes(id)) {
    let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'rare'
    if (id === 'complete_monthly_set') rarity = 'epic'
    return { category: 'milestone' as const, rarity, xpReward: id === 'complete_monthly_set' ? 500 : id === 'complete_weekly_set' ? 250 : 120 }
  }
  if (['first_week_active', 'first_month_active', 'first_year_active'].includes(id)) {
    let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
    if (id === 'first_year_active') rarity = 'epic'
    else if (id === 'first_month_active') rarity = 'rare'
    return { category: 'milestone' as const, rarity, xpReward: id === 'first_year_active' ? 500 : id === 'first_month_active' ? 100 : 25 }
  }
  if (id.startsWith('read_')) {
    const match = id.match(/read_(\d+)_articles/)
    if (match) {
      const count = parseInt(match[1], 10)
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
      if (count >= 500) rarity = 'epic'
      else if (count >= 100) rarity = 'rare'
      return { category: 'activity' as const, rarity, xpReward: count }
    }
  }
  if (id.startsWith('follow_')) {
    const match = id.match(/follow_(\d+)_users/)
    if (match) return { category: 'social' as const, rarity: 'common' as const, xpReward: parseInt(match[1], 10) * 2 }
    if (id === 'follow_first_user') return { category: 'social' as const, rarity: 'common' as const, xpReward: 5 }
  }
  if (id.startsWith('get_')) {
    const match = id.match(/get_(\d+)_followers/)
    if (match) {
      const count = parseInt(match[1], 10)
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common'
      if (count >= 1000) rarity = 'legendary'
      else if (count >= 500) rarity = 'epic'
      else if (count >= 100) rarity = 'rare'
      return { category: 'social' as const, rarity, xpReward: count * 3 }
    }
  }
  if (['article_trending', 'article_featured', 'article_editor_choice'].includes(id)) {
    let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'rare'
    if (id === 'article_editor_choice') rarity = 'epic'
    else if (id === 'article_featured') rarity = 'rare'
    return { category: 'milestone' as const, rarity, xpReward: id === 'article_editor_choice' ? 500 : id === 'article_featured' ? 300 : 200 }
  }
  if (['community_helper', 'mentor', 'ambassador'].includes(id)) {
    let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'epic'
    if (id === 'ambassador') rarity = 'legendary'
    return { category: 'milestone' as const, rarity, xpReward: id === 'ambassador' ? 1000 : id === 'mentor' ? 500 : 300 }
  }
  return { category: 'activity' as const, rarity: 'common' as const, xpReward: 50 }
}

const categoryIcons: Record<string, LucideIcon> = {
  level: Target,
  streak: Flame,
  activity: PenSquare,
  milestone: Award,
  social: Users,
}

type FilterValue = 'all' | 'unlocked' | 'inProgress' | 'locked'

function AchievementMedallion({ Icon, unlocked }: { Icon: LucideIcon; unlocked: boolean }) {
  return (
    <div
      className={cn(
        'flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-border/60 sm:h-16 sm:w-16',
        unlocked ? 'bg-primary/10 text-primary' : 'bg-muted/50 text-muted-foreground'
      )}
    >
      {unlocked ? (
        <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
      ) : (
        <Lock className="h-5 w-5 sm:h-6 sm:w-6" />
      )}
    </div>
  )
}

export default function AchievementsPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  useDocumentTitle(t('achievements.pageTitle'))
  const { user } = useAuthStore()
  const { achievements: storeAchievements } = useGamificationStore((s) => ({ achievements: s.achievements }))

  const [filter, setFilter] = useState<FilterValue>('all')

  const all = useMemo(
    () => storeAchievements.map((a) => ({ ...a, ...getAchievementMetadata(a.id) })),
    [storeAchievements]
  )

  const filtered = useMemo(() => {
    if (filter === 'all') return all
    if (filter === 'unlocked') return all.filter((a) => a.unlocked)
    if (filter === 'inProgress' || filter === 'locked') return all.filter((a) => !a.unlocked)
    return all
  }, [all, filter])

  const filterOptions: Array<{ value: FilterValue; labelKey: string }> = [
    { value: 'all', labelKey: 'achievements.filters.all' },
    { value: 'unlocked', labelKey: 'achievements.unlocked' },
    { value: 'inProgress', labelKey: 'achievements.inProgress' },
    { value: 'locked', labelKey: 'achievements.locked' },
  ]

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out">
          <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3" aria-label={t('common.back')}>
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">{t('common.back')}</span>
              </Button>
              <Separator orientation="vertical" className="hidden h-5 sm:block" />
              <h1 className="truncate text-base font-semibold text-foreground">{t('achievements.pageTitle')}</h1>
            </div>
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <ThemeToggle />
              <AccountSheet />
            </div>
          </div>
        </header>
        <main className="container flex min-h-[50vh] items-center justify-center px-4 py-12">
          <p className="text-sm text-muted-foreground">{t('auth.title')}</p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3" aria-label={t('common.back')}>
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <h1 className="truncate text-base font-semibold text-foreground">{t('achievements.pageTitle')}</h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <ThemeToggle />
            <AccountSheet />
          </div>
        </div>
      </header>

      <main className="container px-4 py-6 sm:px-6 sm:py-8">
        {/* Title — large, bold */}
        <h2 className="mb-4 text-2xl font-bold tracking-tight text-foreground sm:mb-5 sm:text-3xl">
          {t('achievements.pageTitle')}
        </h2>

        {/* Filter pills — horizontal, scrollable on mobile, animated indicator */}
        <div className="relative mb-6 flex gap-2 overflow-x-auto pb-1 scrollbar-hide sm:mb-8 sm:flex-wrap">
          {filterOptions.map((opt) => (
            <motion.button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className={cn(
                'relative shrink-0 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium min-h-[40px] transition-colors duration-200',
                filter === opt.value
                  ? 'z-10 text-primary-foreground'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
              )}
            >
              {filter === opt.value && (
                <motion.span
                  layoutId="achievements-filter-pill"
                  className="absolute inset-0 z-0 rounded-[var(--radius-md)] bg-primary"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  aria-hidden
                />
              )}
              <span className="relative z-10">{t(opt.labelKey)}</span>
            </motion.button>
          ))}
        </div>

        {/* Grid of achievement cards — 2 cols mobile, 3–4 desktop */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border/60 bg-muted/5 py-16">
            <Trophy className="h-12 w-12 text-muted-foreground/40" />
            <p className="mt-3 text-sm font-medium text-muted-foreground">{t('achievements.noAchievements')}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t('achievements.noAchievementsDescription')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((a) => {
              const Icon = categoryIcons[a.category] ?? Trophy
              return (
                <motion.article
                  key={a.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    'flex flex-col items-center rounded-[var(--radius-lg)] border border-border/60 bg-muted/15 p-4 text-center transition-colors',
                    'hover:bg-muted/25 hover:border-border/80'
                  )}
                >
                  <AchievementMedallion Icon={Icon} unlocked={!!a.unlocked} />
                  <h3 className="mt-3 line-clamp-2 text-sm font-semibold text-foreground">
                    {a.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {a.description}
                  </p>
                </motion.article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
