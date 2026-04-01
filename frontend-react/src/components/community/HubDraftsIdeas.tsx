import { Link } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { PenNib, ArrowRight, Clock } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useQuery } from '@tanstack/react-query'
import { getDrafts } from '@/api/drafts'
import type { Article } from '@/types/article'

export function HubDraftsIdeas() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  const user = useAuthStore((s) => s.user)
  
  const { data: drafts = [] } = useQuery<Article[], Error>({
    queryKey: ['drafts', 'hub'],
    queryFn: () => getDrafts(0, 1),
    enabled: !!user,
    staleTime: 60 * 1000,
  })

  if (!user) return null

  const latestDraft = drafts[0]

  return (
    <section 
      className={cn(
        "flex flex-col h-full justify-between rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 group relative overflow-hidden shadow-sm"
      )}
      aria-label="Drafts & Ideas"
    >
      <div className="absolute -right-4 -top-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <PenNib size={80} weight="duotone" className="text-primary" />
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] bg-primary/20 text-primary">
            <PenNib weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <h3 className="text-sm font-bold text-foreground">
            {t('communityHub.widgets.drafts.title')}
          </h3>
        </div>
        
        {latestDraft ? (
          <div className="mt-3">
            <p className="text-sm font-medium text-foreground line-clamp-2">
              {latestDraft.title || t('communityHub.widgets.drafts.untitled')}
            </p>
            <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
              <Clock size={12} />
              <span>{new Date(latestDraft.updatedAt || latestDraft.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground mt-2 max-w-[90%]">
            {t('communityHub.widgets.drafts.empty')}
          </p>
        )}
      </div>

      <Link
        to={latestDraft ? `${communityBase}/articles/create?draft=${latestDraft.id}` : `${communityBase}/articles/create`}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[var(--radius-sm)] w-fit z-10 relative"
      >
        {latestDraft ? t('communityHub.widgets.drafts.continue') : t('communityHub.widgets.drafts.create')}
        <ArrowRight size={14} />
      </Link>
    </section>
  )
}
