import { Link } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { PenNib, ArrowRight } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'

export function HubDraftsIdeas() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  const user = useAuthStore((s) => s.user)
  
  if (!user) return null

  return (
    <section 
      className={cn(
        "flex flex-col h-full justify-between rounded-[var(--radius-lg)] border border-primary/20 bg-primary/5 p-4 transition-colors hover:bg-primary/10",
        "relative overflow-hidden group"
      )}
      aria-label="Drafts & Ideas"
    >
      <div className="absolute -right-4 -top-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <PenNib size={80} weight="duotone" className="text-primary" />
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/20 text-primary">
            <PenNib weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <h3 className="text-sm font-bold text-foreground">
            {t('communityHub.widgets.drafts')}
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mt-2 max-w-[90%]">
          У вас есть черновик, до публикации осталось совсем немного!
        </p>
      </div>

      <Link
        to="/drafts"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded w-fit"
      >
        Продолжить писать
        <ArrowRight size={14} />
      </Link>
    </section>
  )
}
