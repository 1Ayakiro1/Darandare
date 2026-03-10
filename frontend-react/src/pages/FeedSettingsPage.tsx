/**
 * Feed Settings (My Hubs) — choose which hubs to follow for personalized feed.
 * Grid of hub cards (banner color, avatar, title + subscribe button), same layout/adaptation as PostsCatalogPage.
 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getHubGroupsWithHubs, hubsQueryOptions } from '@/api/hubs';
import { useHubSubscription } from '@/hooks/useHubSubscription';
import { queryKeys } from '@/lib/queryConstants';
import type { HubGroup, HubWithSubscription } from '@/types/hub';
import { getHubDisplayName, getHubGroupDisplayName } from '@/lib/hub-i18n';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm';

function normalizeSearch(q: string): string {
  return q.trim().toLowerCase();
}

function filterGroupsBySearch(
  groups: HubGroup[],
  searchQuery: string,
  t: (key: string) => string
): { group: HubGroup; hubs: HubWithSubscription[] }[] {
  const norm = normalizeSearch(searchQuery);
  return groups
    .map((group) => {
      const groupName = getHubGroupDisplayName(group, t).toLowerCase();
      const matchingHubs =
        norm === ''
          ? group.hubs ?? []
          :           (group.hubs ?? []).filter((hub) => {
              const name = getHubDisplayName(hub, t).toLowerCase();
              const slug = hub.slug.toLowerCase();
              return name.includes(norm) || slug.includes(norm) || groupName.includes(norm);
            });
      return { group, hubs: matchingHubs };
    })
    .filter(({ hubs }) => hubs.length > 0);
}

export default function FeedSettingsPage() {
  const { t } = useTranslation();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const { toggleMutation } = useHubSubscription();

  useDocumentTitle(t('appShell.secondPanel.configureFeed'));

  const { data: groups = [], isLoading } = useQuery({
    queryKey: queryKeys.hubGroupsWithHubs(realmSlug),
    queryFn: () => getHubGroupsWithHubs(realmId),
    ...hubsQueryOptions,
  });

  const [searchInput, setSearchInput] = useState('');
  const filteredGroupSections = useMemo(
    () => filterGroupsBySearch(groups, searchInput, t),
    [groups, searchInput, t]
  );
  const hasAnyHubs = useMemo(
    () => groups.some((g) => (g.hubs?.length ?? 0) > 0),
    [groups]
  );

  const handleToggle = (hubId: string) => {
    toggleMutation.mutate(hubId);
  };

  const content = (
    <main id="main" className="container py-6 px-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative w-full max-w-xs">
          <MagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            size={16}
            aria-hidden
          />
          <Input
            type="search"
            placeholder={t('common.search')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-10 w-full rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none pl-9 text-sm placeholder:text-muted-foreground focus-visible:bg-background transition-colors"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6" aria-busy="true">
          {Array.from({ length: 3 }).map((_, sectionIndex) => (
            <div key={sectionIndex} className="space-y-3">
              <Skeleton className="h-9 w-48 rounded-[var(--radius-md)]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton
                    // eslint-disable-next-line react/no-array-index-key
                    key={i}
                    className="h-28 w-full rounded-[var(--radius-md)]"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-8" aria-label={t('feedSettings.myHubsTitle')}>
          {!hasAnyHubs ? (
            <p className="text-sm text-muted-foreground">{t('feedSettings.myHubsEmpty')}</p>
          ) : filteredGroupSections.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('feedSettings.searchNoResults')}</p>
          ) : (
            <Accordion type="single" collapsible className="space-y-3">
              {filteredGroupSections.map(({ group, hubs }) => {
                const subscribedInGroup = hubs.filter((h) => h.subscribed).length
                const totalInGroup = hubs.length
                return (
                <AccordionItem
                  key={group.id}
                  value={group.id}
                  className="rounded-[var(--radius-md)] border border-border/60 px-4"
                >
                  <AccordionTrigger className="py-3.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground hover:no-underline hover:text-foreground data-[state=open]:text-foreground">
                    <span className="flex-1 truncate text-left">{getHubGroupDisplayName(group, t)}</span>
                    <span className="shrink-0 text-xs font-normal normal-case tracking-normal text-muted-foreground/80 tabular-nums">
                      {subscribedInGroup}/{totalInGroup}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pt-0 pb-4">
                    <ul
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 list-none p-0 m-0"
                      role="list"
                    >
                      {hubs.map((hub) => (
                        <li key={hub.id} className="min-w-0">
                          <HubCard hub={hub} onToggle={handleToggle} disabled={toggleMutation.isPending} className="h-full" />
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              )
              })}
            </Accordion>
          )}
        </div>
      )}
    </main>
  );

  return <div className="min-h-screen bg-background">{content}</div>;
}

const HUB_BANNER_CLASSES = [
  'bg-gradient-to-br from-sky-500/80 via-cyan-400/80 to-emerald-400/80',
  'bg-gradient-to-br from-violet-500/80 via-fuchsia-500/80 to-rose-500/80',
  'bg-gradient-to-br from-amber-400/80 via-orange-500/80 to-rose-500/80',
  'bg-gradient-to-br from-emerald-400/80 via-teal-400/80 to-sky-500/80',
  'bg-gradient-to-br from-slate-600/90 via-slate-700/90 to-slate-900/90',
];

function getHubBannerClass(hub: HubWithSubscription): string {
  const key = hub.slug || hub.id;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % HUB_BANNER_CLASSES.length;
  return HUB_BANNER_CLASSES[index];
}

interface HubCardProps {
  hub: HubWithSubscription;
  onToggle: (hubId: string) => void;
  disabled?: boolean;
  className?: string;
}

function HubCard({ hub, onToggle, disabled, className }: HubCardProps) {
  const { t } = useTranslation();
  const bannerClass = getHubBannerClass(hub);
  const isSubscribed = hub.subscribed;

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none min-h-0 transition-all duration-150 hover:bg-surface-hover/60 active:scale-[0.99] active:opacity-95 focus-within:outline-none focus-within:ring-2 focus-within:ring-primary/40 focus-within:ring-offset-2',
        className
      )}
    >
      {/* Banner placeholder: colorful gradient, reserved for future R2 banner */}
      <div
        className={`relative w-full shrink-0 overflow-hidden aspect-[3/1] flex items-center justify-center ${bannerClass}`}
        aria-hidden
      />

      {/* Content */}
      <div className="relative flex flex-1 flex-col min-h-0 bg-surface-subtle px-4 pb-4 pt-4 transition-colors group-hover:bg-surface-hover/60">
        {/* Hub name */}
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-foreground truncate">{getHubDisplayName(hub, t)}</h3>
        </div>

        {/* Subscribe / unsubscribe button */}
        <Button
          type="button"
          size="sm"
          disabled={disabled}
          onClick={() => onToggle(hub.id)}
          variant={isSubscribed ? 'outline' : 'default'}
          className="mt-3 h-9 w-full rounded-[var(--radius-sm)] font-semibold"
        >
          {isSubscribed ? t('feedSettings.unsubscribe') : t('feedSettings.subscribe')}
        </Button>
      </div>
    </article>
  );
}
