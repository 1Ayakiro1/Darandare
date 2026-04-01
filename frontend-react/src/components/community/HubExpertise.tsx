import { Link } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { Brain, ArrowRight } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

export function HubExpertise() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()

  return (
    <section 
      className={cn(
        "flex flex-col h-full justify-between rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 group relative overflow-hidden shadow-sm"
      )}
      aria-label="For Your Expertise"
    >
      <div className="absolute -right-4 -top-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Brain size={80} weight="duotone" className="text-primary" />
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] bg-primary/20 text-primary">
            <Brain weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <h3 className="text-sm font-bold text-foreground">
            {t('communityHub.widgets.expertise')}
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mt-2 max-w-[90%]">
          {t('communityHub.widgets.expertiseDesc', { defaultValue: 'Unanswered questions where your knowledge can help the community.' })}
        </p>
      </div>

      <Link
        to={`${communityBase}/discussions?tab=unanswered`}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[var(--radius-sm)] w-fit"
      >
        {t('communityHub.widgets.helpCommunity', { defaultValue: 'Help the community' })}
        <ArrowRight size={14} />
      </Link>
    </section>
  )
}
