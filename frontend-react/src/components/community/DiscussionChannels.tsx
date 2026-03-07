/**
 * Discord-style discussion channels left panel.
 * Shows categories with collapsible channel groups.
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CaretDown, CaretRight, ListBullets } from '@phosphor-icons/react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { useRealmId } from '@/hooks/useRealm';
import { getDiscussionCategoryDisplayName, getDiscussionCategoryGroupDisplayName, discussionCategoryGroupNameToSlug } from '@/lib/discussion-i18n';
import { cn } from '@/lib/utils';
import { getDiscussionCategories } from '@/api/discussionCategories';
import { Hash } from '@phosphor-icons/react';
import { getGroupIcon } from '@/components/app-shell/discussionCategoryIcons';

interface DiscussionChannelsProps {
  activeCategorySlug?: string | null;
  onCategorySelect: (slug: string | null) => void;
}

export function DiscussionChannels({
  activeCategorySlug,
  onCategorySelect,
}: DiscussionChannelsProps) {
  const { t } = useTranslation();
  const realmId = useRealmId();
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['discussion-categories', realmId ?? ''],
    queryFn: () => getDiscussionCategories(realmId ?? null),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: 'always',
  });

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {/* All discussions */}
      <button
        type="button"
        className={cn(
          'group w-full flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
          !activeCategorySlug && 'bg-primary/5 text-primary'
        )}
        onClick={() => onCategorySelect(null)}
      >
        <LayoutList className="h-4 w-4 shrink-0" />
        <span className="text-sm font-medium">{t('discussions.channels.all')}</span>
      </button>

      <div className="h-px bg-border/50 my-2" />

      {/* Category groups */}
      {groups
        .filter((group) => {
        const slug = discussionCategoryGroupNameToSlug(group.group_name)
        return slug !== 'people-culture' && slug !== 'community'
      })
        .map((group) => {
        const isCollapsed = collapsedGroups.has(group.group_name);
        const GroupIcon = getGroupIcon(group.group_name);
        return (
          <div key={group.group_name} className="mb-1">
            {/* Group header */}
            <button
              type="button"
              className="group w-full flex items-center gap-2 px-2 py-1.5 text-left hover:text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-[var(--radius-sm)]"
              onClick={() => toggleGroup(group.group_name)}
              aria-expanded={!isCollapsed}
            >
              <GroupIcon size={14} weight="regular" className="shrink-0 text-muted-foreground/60 group-hover:text-muted-foreground" />
              <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground group-hover:text-foreground flex-1 min-w-0 truncate">
                {getDiscussionCategoryGroupDisplayName(group.group_name, t)}
              </span>
              {isCollapsed ? (
                <CaretRight size={12} className="shrink-0 text-muted-foreground/60" />
              ) : (
                <CaretDown size={12} className="shrink-0 text-muted-foreground/60" />
              )}
            </button>

            {/* Channels */}
            <div
              className="grid transition-[grid-template-rows] duration-200 ease-out"
              style={{ gridTemplateRows: isCollapsed ? '0fr' : '1fr' }}
            >
              <div className="ml-1 min-h-0 space-y-0.5 overflow-hidden">
                {group.categories.map((cat) => {
                  const isActive = activeCategorySlug === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={cn(
                        'group w-full flex items-center gap-2 rounded-[var(--radius-sm)] px-3 py-1.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                        isActive && 'bg-primary/5 text-primary'
                      )}
                      onClick={() => onCategorySelect(cat.slug)}
                      title={cat.description ?? undefined}
                    >
                      <Hash
                        size={14}
                        weight="regular"
                        className={cn(
                          'shrink-0',
                          isActive ? 'text-primary' : 'text-muted-foreground/60 group-hover:text-muted-foreground'
                        )}
                        aria-hidden
                      />
                      <span
                        className={cn(
                          'text-sm truncate',
                          isActive
                            ? 'font-medium text-primary'
                            : 'text-muted-foreground group-hover:text-foreground'
                        )}
                      >
                        {getDiscussionCategoryDisplayName(cat.slug, t, cat.name)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
