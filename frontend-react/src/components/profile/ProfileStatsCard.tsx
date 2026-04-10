import { NotePencil, Heart, ChatCircle } from '@phosphor-icons/react'
import { ScrollableWithVerticalFade } from '@/components/ScrollableWithVerticalFade'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

const SIDEBAR_CARD = 'rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm'

export interface ProfileStatsCardProps {
  articles: number
  likes: number
  comments: number
  fillHeight?: boolean
}

export function ProfileStatsCard({ articles, likes, comments, fillHeight }: ProfileStatsCardProps) {
  const { t } = useTranslation()
  
  // Отладочное логирование
  console.log('[ProfileStatsCard] articles count:', articles, 'type:', typeof articles)
  
  const items = [
    { icon: NotePencil, value: articles, label: t('profile.articlesCount') },
    { icon: Heart, value: likes, label: t('profile.likesCount') },
    { icon: ChatCircle, value: comments, label: t('profile.commentsCount') },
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
