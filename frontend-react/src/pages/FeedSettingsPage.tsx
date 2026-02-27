/**
 * Feed Settings (My Hubs) — choose which hubs to follow for personalized feed.
 * Summary, empty state, optional search and accordion per analysis-feed-settings-page.md.
 */
import { useRef, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getHubGroupsWithHubs, hubsQueryOptions } from '@/api/hubs';
import { useHubSubscription } from '@/hooks/useHubSubscription';
import { queryKeys } from '@/lib/queryConstants';
import { HUB_SEARCH_THRESHOLD, HUB_ACCORDION_GROUPS_THRESHOLD } from '@/lib/feed-settings-constants';
import { SiteHeader } from '@/components/SiteHeader';
import { HubSubscriptionList } from '@/components/community/HubSubscriptionList';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppShell } from '@/components/app-shell';
import { Search } from 'lucide-react';
import { useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm';

export default function FeedSettingsPage() {
  const { t } = useTranslation();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const { insideAppShell } = useAppShell();
  const { toggleMutation } = useHubSubscription();
  const [searchQuery, setSearchQuery] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useDocumentTitle(t('appShell.secondPanel.configureFeed'));

  const { data: groups = [], isLoading } = useQuery({
    queryKey: queryKeys.hubGroupsWithHubs(realmSlug),
    queryFn: () => getHubGroupsWithHubs(realmId),
    ...hubsQueryOptions,
  });

  const totalHubs = useMemo(
    () => groups.reduce((sum, g) => sum + g.hubs.length, 0),
    [groups]
  );
  const subscribedCount = useMemo(
    () => groups.reduce((sum, g) => sum + g.hubs.filter((h) => h.subscribed).length, 0),
    [groups]
  );

  const showSearch = totalHubs >= HUB_SEARCH_THRESHOLD;
  const useAccordion = groups.length >= HUB_ACCORDION_GROUPS_THRESHOLD;

  const handleToggle = (hubId: string) => {
    toggleMutation.mutate(hubId);
  };

  const scrollToList = () => {
    if (showSearch && searchInputRef.current) {
      searchInputRef.current.focus();
    }
    if (listRef.current) {
      listRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const content = (
    <main className="container max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24">
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t('appShell.secondPanel.configureFeed')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('feedSettings.description')}
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-10 w-full max-w-sm" />
            <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
            <Skeleton className="h-48 w-full rounded-[var(--radius-lg)]" />
          </div>
        ) : (
          <>
            {/* Summary or empty state */}
            <div className="rounded-[var(--radius-lg)] bg-muted/30 px-4 py-3 sm:px-4 sm:py-3">
              {subscribedCount > 0 ? (
                <p className="text-sm text-muted-foreground">
                  {totalHubs > 0 && subscribedCount < totalHubs
                    ? t('feedSettings.summaryOfTotal', {
                        count: subscribedCount,
                        total: totalHubs,
                      })
                    : t('feedSettings.summary', { count: subscribedCount })}
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    {t('feedSettings.emptyStateTitle')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t('feedSettings.emptyStateDescription')}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-1"
                    onClick={scrollToList}
                  >
                    {t('feedSettings.emptyStateCta')}
                  </Button>
                </div>
              )}
            </div>

            {/* Search when many hubs */}
            {showSearch && (
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none"
                  aria-hidden
                />
                <Input
                  ref={searchInputRef}
                  type="search"
                  placeholder={t('feedSettings.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 min-h-[44px]"
                  aria-label={t('feedSettings.searchPlaceholder')}
                />
              </div>
            )}

            {/* Hub list */}
            <div ref={listRef} tabIndex={-1} aria-label={t('feedSettings.myHubsTitle')}>
              <HubSubscriptionList
                groups={groups}
                getIsSubscribed={(hub) => hub.subscribed}
                onToggle={handleToggle}
                disabled={toggleMutation.isPending}
                searchQuery={searchQuery}
                useAccordion={useAccordion}
              />
            </div>
          </>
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
