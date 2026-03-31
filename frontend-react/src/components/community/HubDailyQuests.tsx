import { useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { CheckCircle, Target, Coin } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'

export function HubDailyQuests() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const [quests, setQuests] = useState([
    { id: 1, title: 'Прочитай одну статью', completed: true, reward: 5 },
    { id: 2, title: 'Оставь один осмысленный комментарий', completed: false, reward: 15 },
    { id: 3, title: 'Поставь 3 реакции', completed: false, reward: 10, progress: 1, total: 3 },
  ])
  
  if (!user) return null

  const completedCount = quests.filter(q => q.completed).length
  const totalQuests = quests.length

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border-0 bg-surface-subtle shadow-none p-4",
        "relative overflow-hidden min-h-[300px]"
      )}
      aria-label="Daily Streak & Quests"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-500">
            <Target weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground leading-tight">
              {t('communityHub.widgets.quests')}
            </h3>
            <p className="text-xs text-muted-foreground">
              {completedCount} из {totalQuests} выполнено
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-3">
        {quests.map((q) => (
          <div key={q.id} className="flex items-center gap-3">
            <button 
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                q.completed 
                  ? "border-primary bg-primary text-primary-foreground" 
                  : "border-muted-foreground/30 hover:border-primary/50"
              )}
            >
              {q.completed && <CheckCircle weight="fill" size={14} />}
            </button>
            <div className="flex-1 min-w-0">
              <p className={cn(
                "text-sm truncate",
                q.completed ? "text-muted-foreground line-through" : "text-foreground"
              )}>
                {q.title}
              </p>
              {q.total && !q.completed && (
                <div className="mt-1 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500" 
                    style={{ width: `${(q.progress! / q.total) * 100}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs font-medium text-orange-500 shrink-0">
              +{q.reward}
              <Coin weight="fill" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
