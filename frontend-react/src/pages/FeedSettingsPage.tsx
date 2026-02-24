/**
 * Feed Settings (My Hubs) — choose which hubs to follow for personalized feed
 */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getHubDisplayName, getHubGroupDisplayName } from '@/lib/hub-i18n';
import { getHubGroupsWithHubs, hubsQueryOptions } from '@/api/hubs';
import { useHubSubscription } from '@/hooks/useHubSubscription';
import { queryKeys } from '@/lib/queryConstants';
import { SiteHeader } from '@/components/SiteHeader';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppShell } from '@/components/app-shell';
import { cn } from '@/lib/utils';

export default function FeedSettingsPage() {
  const { t } = useTranslation();
  const { insideAppShell } = useAppShell();
  const { toggleMutation } = useHubSubscription();
  useDocumentTitle(t('appShell.secondPanel.configureFeed'));

  const { data: groups = [], isLoading } = useQuery({
    queryKey: queryKeys.hubGroupsWithHubs(),
    queryFn: getHubGroupsWithHubs,
    ...hubsQueryOptions,
  });

  const handleToggle = (hubId: string) => {
    toggleMutation.mutate(hubId);
  };

  const content = (
    <main className="container max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24">
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {t('appShell.secondPanel.configureFeed')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('feedSettings.description')}
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-32" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <Card key={group.id}>
                <CardHeader className="pb-2">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    {getHubGroupDisplayName(group, t)}
                  </h2>
                </CardHeader>
                <CardContent className="space-y-2">
                  {group.hubs.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-2">
                      {t('feedSettings.noHubs')}
                    </p>
                  ) : (
                    group.hubs.map((hub) => (
                      <label
                        key={hub.id}
                        className={cn(
                          'flex items-center justify-between gap-4 rounded-lg border border-border/60 p-3 min-h-[44px]',
                          'hover:bg-surface-hover/50 transition-colors cursor-pointer'
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-sm">{getHubDisplayName(hub, t)}</span>
                          {hub.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {hub.description}
                            </p>
                          )}
                        </div>
                        <Switch
                          checked={hub.subscribed}
                          onCheckedChange={() => handleToggle(hub.id)}
                          disabled={toggleMutation.isPending}
                          aria-label={t('feedSettings.subscribeTo', { name: getHubDisplayName(hub, t) })}
                          className="shrink-0"
                        />
                      </label>
                    ))
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );

  if (insideAppShell) {
    return <div className="min-h-screen bg-background">{content}</div>;
  }
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      {content}
    </div>
  );
}
