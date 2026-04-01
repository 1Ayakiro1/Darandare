import { useTranslation } from '@/hooks/useTranslation'
import { Trophy } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { Link } from 'react-router'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'

export function HubAchievements() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const achievements = useGamificationStore((s) => s.achievements)
  
  if (!user) return null

  const unlockedCount = achievements.filter((a) => a.unlocked).length
  const totalCount = achievements.length
  const recentAchievements = achievements.filter((a) => a.unlocked).slice(-3)

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 relative overflow-hidden group shadow-sm"
      )}
      aria-label="Achievements"
    >
      <div className="flex items-center justify-between mb-4 relative z-10">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-primary/10 text-primary">
            <Trophy weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground leading-tight">
              {t('communityHub.widgets.achievements.title', { defaultValue: 'Achievements' })}
            </h3>
            <p className="text-xs text-muted-foreground">
              {unlockedCount} {t('common.of')} {totalCount} {t('common.complete', { defaultValue: 'unlocked' })}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-3 relative z-10">
        {recentAchievements.length > 0 ? (
          recentAchievements.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <div className="h-6 w-6 shrink-0 rounded-[var(--radius-full)] bg-primary/20 flex items-center justify-center">
                <Trophy size={12} className="text-primary" weight="fill" />
              </div>
              <span className="text-sm font-medium text-foreground truncate">
                {t(`achievements.${a.id}.title`, { defaultValue: a.title })}
              </span>
            </div>
          ))
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground text-center">
            {t('communityHub.widgets.achievements.empty', { defaultValue: 'Complete quests to earn achievements' })}
          </div>
        )}
      </div>

      <Link
        to={`/profile/${user.id}?tab=achievements`}
        className="mt-4 text-xs font-medium text-primary hover:underline w-fit relative z-10"
      >
        {t('communityHub.widgets.achievements.viewAll', { defaultValue: 'View all' })}
      </Link>
      
      <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
        <Trophy size={100} weight="duotone" className="text-primary" />
      </div>
    </section>
  )
}
