import { useTranslation } from '@/hooks/useTranslation'
import { CheckCircle, Target, Coin } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'

export function HubDailyQuests() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const quests = useGamificationStore((s) => s.dailyQuests)
  const completeQuest = useGamificationStore((s) => s.completeQuest)
  
  if (!user) return null

  const completedCount = quests.filter(q => q.completed).length
  const totalQuests = quests.length

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 relative overflow-hidden min-h-[200px] shadow-sm"
      )}
      aria-label="Daily Streak & Quests"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-primary/10 text-primary">
            <Target weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground leading-tight">
              {t('communityHub.widgets.quests.title', { defaultValue: 'Daily Quests' })}
            </h3>
            <p className="text-xs text-muted-foreground">
              {completedCount} {t('common.of')} {totalQuests} {t('common.complete')}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-3">
        {quests.map((q: any) => (
          <div key={q.id} className="flex items-center gap-3">
            <button 
              onClick={() => !q.completed && completeQuest(q.id)}
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-full)] border transition-colors",
                q.completed 
                  ? "border-primary bg-primary text-primary-foreground" 
                  : "border-muted-foreground/30 hover:border-primary/50"
              )}
              aria-label={q.completed ? t('communityHub.widgets.quests.completed') : t('communityHub.widgets.quests.markComplete')}
            >
              {q.completed && <CheckCircle weight="fill" size={14} />}
            </button>
            <div className="flex-1 min-w-0">
              <p className={cn(
                "text-sm truncate",
                q.completed ? "text-muted-foreground line-through" : "text-foreground"
              )}>
                {t(`quests.${q.id}.title`, { defaultValue: q.title })}
              </p>
              {/* If quests had progress, we would show it here, but they don't natively in this store. */}
            </div>
            <div className="flex items-center gap-1 text-xs font-medium text-primary shrink-0">
              +{q.xpReward}
              <Coin weight="fill" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
