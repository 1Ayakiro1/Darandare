import { Link } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { Lightbulb, CaretRight } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useQuery } from '@tanstack/react-query'
import { getDiscussions } from '@/api/discussions'
import { Skeleton } from '@/components/ui/skeleton'

export function HubExpertise() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  const user = useAuthStore((s) => s.user)
  
  // В реальном приложении здесь должен быть запрос интересов пользователя
  const expertiseTags = ['React', 'TypeScript', 'Frontend']
  
  // Запрашиваем дискуссии, фильтруя по тегам экспертизы (пока просто берем последние)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['expertise-discussions', 'latest', 3],
    queryFn: () => getDiscussions({ limit: 3, sort: 'newest' }),
    staleTime: 5 * 60 * 1000,
  })

  if (!user) return null

  const discussions = data?.data ?? []

  if (isError) {
    return null
  }

  if (isLoading) {
    return <Skeleton className="h-[300px] w-full rounded-[var(--radius-lg)]" />
  }

  if (discussions.length === 0) return null;

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border-0 bg-surface-subtle shadow-none p-4",
        "relative overflow-hidden min-h-[300px]"
      )}
      aria-label="For Your Expertise"
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Lightbulb weight="fill" className="h-4 w-4" aria-hidden />
        </div>
        <div>
          <h3 className="text-base font-semibold text-foreground leading-tight">
            {t('communityHub.widgets.expertise')}
          </h3>
          <p className="text-xs text-muted-foreground">
            {expertiseTags.join(' • ')}
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-3 flex flex-col justify-center">
        {discussions.map((q) => (
          <Link
            key={q.id}
            to={`${communityBase}/discussions/${q.id}`}
            className="group block rounded-[var(--radius-md)] border border-border/40 bg-background/50 p-3 transition-colors hover:bg-surface-hover/80"
          >
            <div className="flex justify-between items-start gap-2">
              <h4 className="text-sm font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                {q.title}
              </h4>
              <CaretRight size={14} className="shrink-0 text-muted-foreground group-hover:text-primary mt-0.5" />
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              {q.tags && q.tags.length > 0 && (
                <span className="inline-flex items-center rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                  {q.tags[0]}
                </span>
              )}
              <span>{q.repliesCount || 0} ответов</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
