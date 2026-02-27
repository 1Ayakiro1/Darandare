/**
 * Mobile sidebar card: My Hubs — subscribed hubs + link to feed settings.
 * Reused in Articles and Posts mobile sidebars.
 */
import { useNavigate, Link } from 'react-router';
import { useCommunityBasePath, useRealmId, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryConstants';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { getHubDisplayName } from '@/lib/hub-i18n';
import { useAuthStore } from '@/stores/authStore';
import { getSubscribedHubs, hubsQueryOptions } from '@/api/hubs';
import { MobileSidebarCard } from './MobileHorizontalSidebar';

const MAX_HUBS = 5;

export function MobileSidebarMyHubs() {
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const realmSlug = useRealmSlugOrDefault();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const { data: hubs = [], isLoading } = useQuery({
    queryKey: queryKeys.subscribedHubs(realmSlug),
    queryFn: () => getSubscribedHubs(realmId ?? null),
    ...hubsQueryOptions,
    enabled: !!user?.id,
  });

  const displayHubs = hubs.slice(0, MAX_HUBS);

  if (!user) {
    return null;
  }

  return (
    <MobileSidebarCard>
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
        <span className="text-sm font-semibold text-foreground">{t('feedSettings.myHubsTitle')}</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 min-w-[44px] text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
          onClick={() => navigate(`${communityBase}/feed-settings`)}
          aria-label={t('feedSettings.manage')}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      {isLoading ? (
        <div className="space-y-2 flex-1 min-h-0">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-[var(--radius-md)]" />
          ))}
        </div>
      ) : displayHubs.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 bg-surface-subtle py-6 text-center">
          <p className="text-xs text-muted-foreground mb-2">{t('feedSettings.myHubsEmpty')}</p>
          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            onClick={() => navigate(`${communityBase}/feed-settings`)}
          >
            {t('feedSettings.manage')}
          </Button>
        </div>
      ) : (
        <div className="space-y-1 flex-1 min-h-0 overflow-y-auto">
          {displayHubs.map((hub) => (
            <Link
              key={hub.id}
              to={`${communityBase}/hubs/${hub.slug}`}
              className="block min-h-[44px] rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="text-[13px] font-medium text-foreground hover:text-primary transition-colors">
                {getHubDisplayName(hub, t)}
              </span>
            </Link>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start mt-1 min-h-[44px] text-xs text-muted-foreground"
            onClick={() => navigate(`${communityBase}/feed-settings`)}
          >
            {t('feedSettings.manage')}
          </Button>
        </div>
      )}
    </MobileSidebarCard>
  );
}
