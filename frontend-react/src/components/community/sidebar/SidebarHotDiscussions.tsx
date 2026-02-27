/**
 * Hot discussions sidebar block (for Discussions page).
 * Shows the most active discussions in the last 24h.
 */
import { useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm';
import { useQuery } from '@tanstack/react-query';
import { Flame, MessageSquare } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { getDiscussions } from '@/api/discussions';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

export function SidebarHotDiscussions() {
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ['sidebar-hot-discussions', realmId ?? ''],
    queryFn: () =>
      getDiscussions({
        sort: 'active',
        limit: 5,
        realmId: realmId ?? undefined,
      }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const discussions = data?.discussions ?? [];

  return (
    <SidebarCard>
      <SidebarCardHeader title={t('discussions.sidebar.hot')} />
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-[var(--radius-md)] px-3 py-2 space-y-1">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : discussions.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 py-6 text-center">
          <Flame className="h-5 w-5 mx-auto text-muted-foreground/40 mb-1" />
          <p className="text-xs text-muted-foreground">{t('discussions.sidebar.noHot')}</p>
        </div>
      ) : (
        <div className="space-y-1">
          {discussions.map((d) => (
            <button
              key={d.id}
              type="button"
              className="group w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              onClick={() => navigate(`${communityBase}/discussions/${d.id}`)}
            >
              <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                {d.title}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                <span className="flex items-center gap-0.5">
                  <MessageSquare className="h-3 w-3" />
                  {d.replies_count}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </SidebarCard>
  );
}
