import { Flame } from '@phosphor-icons/react'
import { Progress } from '@/components/ui/progress'
import { ScrollableWithVerticalFade } from '@/components/ScrollableWithVerticalFade'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

const SIDEBAR_CARD = 'rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm'

export interface LevelCardProps {
  level: number
  xpProgress: number
  xpCurrent: number
  xpRequired: number
  streak: number
  fillHeight?: boolean
}

export function LevelCard({
  level,
  xpProgress,
  xpCurrent,
  xpRequired,
  streak,
  fillHeight,
}: LevelCardProps) {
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
