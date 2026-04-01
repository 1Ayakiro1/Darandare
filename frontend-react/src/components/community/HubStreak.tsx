import { useTranslation } from '@/hooks/useTranslation'
import { Flame } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'

export function HubStreak() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const streakDays = useGamificationStore((s) => s.streakDays)
  
  if (!user) return null

  return (
    <section 
      className={cn(
        "flex flex-col justify-center h-full rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 relative overflow-hidden group shadow-sm"
      )}
      aria-label="Daily Streak"
    >
      <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Flame size={80} weight="duotone" className="text-primary" />
      </div>

      <div className="flex items-center gap-3 relative z-10">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-primary/10 text-primary">
          <Flame weight="fill" className="h-5 w-5" aria-hidden />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground leading-tight">
            {t('communityHub.widgets.streak.title', { defaultValue: 'Daily Streak' })}
          </h3>
          <p className="text-2xl font-bold text-primary mt-1">
            {streakDays} {t('common.dayShort', { defaultValue: 'd' })}
          </p>
        </div>
      </div>
    </section>
  )
}
