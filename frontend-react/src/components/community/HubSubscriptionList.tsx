/**
 * Shared hub subscription list: groups → hubs with Switch.
 * Used by FeedSettingsPage and OnboardingPage (step 2).
 * Supports client-side search filter and optional accordion for groups.
 */
import { useMemo, useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { getHubDisplayName, getHubGroupDisplayName } from '@/lib/hub-i18n';
import type { HubGroup, HubWithSubscription } from '@/types/hub';
import { Switch } from '@/components/ui/switch';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function normalizeSearch(q: string): string {
  return q.trim().toLowerCase();
}

function filterGroupsBySearch(
  groups: HubGroup[],
  searchQuery: string,
  t: (key: string) => string
): HubGroup[] {
  const norm = normalizeSearch(searchQuery);
  if (!norm) return groups;
  return groups
    .map((group) => {
      const groupName = getHubGroupDisplayName(group, t).toLowerCase();
      const matchingHubs = group.hubs.filter((hub) => {
        const hubName = getHubDisplayName(hub, t).toLowerCase();
        return hubName.includes(norm) || groupName.includes(norm);
      });
      if (matchingHubs.length === 0) return null;
      return { ...group, hubs: matchingHubs };
    })
    .filter((g): g is HubGroup => g !== null);
}

export interface HubSubscriptionListProps {
  groups: HubGroup[];
  getIsSubscribed: (hub: HubWithSubscription) => boolean;
  onToggle: (hubId: string) => void;
  disabled?: boolean;
  searchQuery?: string;
  useAccordion?: boolean;
}

export function HubSubscriptionList({
  groups,
  getIsSubscribed,
  onToggle,
  disabled = false,
  searchQuery = '',
  useAccordion = false,
}: HubSubscriptionListProps) {
  const { t } = useTranslation();
  const filteredGroups = useMemo(
    () => filterGroupsBySearch(groups, searchQuery, t),
    [groups, searchQuery, t]
  );

  const groupIds = useMemo(() => filteredGroups.map((g) => g.id), [filteredGroups]);
  const [accordionValue, setAccordionValue] = useState<string[]>(() =>
    useAccordion ? groupIds : []
  );

  const expandAll = () => setAccordionValue([...groupIds]);
  const collapseAll = () => setAccordionValue([]);
  const allExpanded = accordionValue.length === groupIds.length && groupIds.length > 0;
  const allCollapsed = accordionValue.length === 0;

  const renderGroupContent = (group: HubGroup, sectionId: string) => (
    <>
      <h2 id={sectionId} className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {getHubGroupDisplayName(group, t)}
      </h2>
      {group.hubs.length === 0 ? (
        <p className="text-sm text-muted-foreground py-2">{t('feedSettings.noHubs')}</p>
      ) : (
        <div className="space-y-2 pt-2">
          {group.hubs.map((hub) => {
            const name = getHubDisplayName(hub, t);
            return (
              <label
                key={hub.id}
                className={cn(
                  'flex items-center justify-between gap-4 rounded-lg border border-border/60 p-3 min-h-[44px]',
                  'hover:bg-surface-hover/50 transition-colors cursor-pointer'
                )}
              >
                <span className="font-medium text-sm text-foreground min-w-0 truncate">
                  {name}
                </span>
                <Switch
                  checked={getIsSubscribed(hub)}
                  onCheckedChange={() => onToggle(hub.id)}
                  disabled={disabled}
                  aria-label={t('feedSettings.subscribeTo', { name })}
                  className="shrink-0"
                />
              </label>
            );
          })}
        </div>
      )}
    </>
  );

  if (filteredGroups.length === 0) {
    return null;
  }

  if (useAccordion) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground h-8 text-xs"
            onClick={expandAll}
            disabled={allExpanded}
          >
            {t('feedSettings.expandAll')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground h-8 text-xs"
            onClick={collapseAll}
            disabled={allCollapsed}
          >
            {t('feedSettings.collapseAll')}
          </Button>
        </div>
        <Accordion
          type="multiple"
          value={accordionValue}
          onValueChange={(v) => setAccordionValue(v as string[])}
          className="space-y-1"
        >
          {filteredGroups.map((group) => {
            const sectionId = `hub-group-${group.id}`;
            return (
              <AccordionItem
                key={group.id}
                value={group.id}
                className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle/50 px-4 data-[state=open]:bg-surface-subtle"
              >
                <AccordionTrigger className="hover:no-underline py-3 text-sm font-semibold text-foreground">
                  {getHubGroupDisplayName(group, t)}
                </AccordionTrigger>
                <AccordionContent className="pt-0 pb-3">
                  {group.hubs.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-2">{t('feedSettings.noHubs')}</p>
                  ) : (
                    <div className="space-y-2">
                      {group.hubs.map((hub) => {
                        const name = getHubDisplayName(hub, t);
                        return (
                          <label
                            key={hub.id}
                            className={cn(
                              'flex items-center justify-between gap-4 rounded-lg border border-border/60 p-3 min-h-[44px]',
                              'hover:bg-surface-hover/50 transition-colors cursor-pointer'
                            )}
                          >
                            <span className="font-medium text-sm text-foreground min-w-0 truncate">
                              {name}
                            </span>
                            <Switch
                              checked={getIsSubscribed(hub)}
                              onCheckedChange={() => onToggle(hub.id)}
                              disabled={disabled}
                              aria-label={t('feedSettings.subscribeTo', { name })}
                              className="shrink-0"
                            />
                          </label>
                        );
                      })}
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    );
  }

  return (
    <div className="space-y-4" aria-busy={disabled}>
      {filteredGroups.map((group) => {
        const sectionId = `hub-group-${group.id}`;
        return (
          <section
            key={group.id}
            aria-labelledby={sectionId}
            className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle/50 p-4"
          >
            {renderGroupContent(group, sectionId)}
          </section>
        );
      })}
    </div>
  );
}
