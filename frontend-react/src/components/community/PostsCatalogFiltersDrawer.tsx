/**
 * Filters drawer for the Posts Catalog page (hub + sort).
 * Same pattern as PostsFiltersDrawer and FiltersDrawer: Drawer on mobile, Sheet on desktop.
 */
import { useCallback, useEffect, useState, useMemo } from 'react';
import { Funnel, X } from '@phosphor-icons/react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { MOBILE_BREAKPOINT } from '@/lib/constants';
import { getHubDisplayName } from '@/lib/hub-i18n';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import type { HubGroup } from '@/types/hub';
import type { BlogsQueryParams } from '@/types/blog';

type CatalogSort = NonNullable<BlogsQueryParams['sort']>;

interface PostsCatalogFiltersDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hubIds: string[];
  sort: CatalogSort;
  hubGroups: HubGroup[];
  onApply: (filters: { hubIds: string[]; sort: CatalogSort }) => void;
  onClear: () => void;
}

function SortChip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={cn(
        'relative shrink-0 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium min-h-[40px] transition-colors duration-200',
        'focus:outline-none focus:ring-2 focus:ring-primary/20',
        selected
          ? 'z-10 text-primary-foreground'
          : 'bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground'
      )}
    >
      {selected && (
        <motion.span
          layoutId="catalog-filter-sort-pill"
          className="absolute inset-0 z-0 rounded-[var(--radius-md)] bg-primary"
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          aria-hidden
        />
      )}
      <span className="relative z-10">{label}</span>
    </motion.button>
  );
}

function FilterSection({
  title,
  badge,
  children,
  className,
}: {
  title: string;
  badge?: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
        {badge !== undefined && badge > 0 && (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export function PostsCatalogFiltersDrawer({
  open,
  onOpenChange,
  hubIds: initialHubIds,
  sort: initialSort,
  hubGroups,
  onApply,
  onClear,
}: PostsCatalogFiltersDrawerProps) {
  const { t } = useTranslation();
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);

  const [localHubIds, setLocalHubIds] = useState<string[]>(initialHubIds);
  const [localSort, setLocalSort] = useState<CatalogSort>(initialSort);
  const [accordionOpen, setAccordionOpen] = useState<string | undefined>(undefined);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (localHubIds.length > 0) count += localHubIds.length;
    if (localSort !== 'newest') count++;
    return count;
  }, [localHubIds, localSort]);

  const resetLocalState = useCallback(() => {
    setLocalHubIds(initialHubIds);
    setLocalSort(initialSort);
  }, [initialHubIds, initialSort]);

  useEffect(() => {
    if (open) resetLocalState();
  }, [open, resetLocalState]);

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) setAccordionOpen(undefined);
    onOpenChange(nextOpen);
  };

  const toggleHub = (hubId: string) => {
    setLocalHubIds((prev) =>
      prev.includes(hubId) ? prev.filter((id) => id !== hubId) : [...prev, hubId]
    );
  };

  const handleApply = () => {
    onApply({ hubIds: localHubIds, sort: localSort });
    onOpenChange(false);
  };

  const handleClearAll = () => {
    setLocalHubIds([]);
    setLocalSort('newest');
    onClear();
    onOpenChange(false);
  };

  const sortOptions: { label: string; value: CatalogSort }[] = [
    { label: t('posts.catalogSortNewest'), value: 'newest' },
    { label: t('posts.catalogSortActivity'), value: 'activity' },
  ];

  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Funnel size={20} className="text-muted-foreground shrink-0" />
          <h2 className="text-lg font-semibold truncate">
            {t('common.filters')}
            {activeFiltersCount > 0 && ` (${activeFiltersCount})`}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => handleClose(false)}
          className="inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] hover:bg-surface-hover transition-colors shrink-0"
          style={{ minWidth: 32, minHeight: 32 }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content: Sort first, then Hub (multi-select) */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-6 min-h-0">
        {/* Sort */}
        <FilterSection title={t('common.sortBy')}>
          <div className="relative -mx-2 flex flex-wrap justify-start gap-2 overflow-x-auto px-2 pb-1 scrollbar-hide sm:mx-0 sm:px-0">
            {sortOptions.map((option) => (
              <SortChip
                key={option.value}
                label={option.label}
                selected={localSort === option.value}
                onClick={() => setLocalSort(option.value)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Hub (multi-select) */}
        <FilterSection
          title={t('posts.catalogHubFilter')}
          badge={localHubIds.length > 0 ? localHubIds.length : undefined}
        >
          <Accordion
            type="single"
            value={accordionOpen}
            onValueChange={setAccordionOpen}
            collapsible
            className="space-y-3"
          >
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setLocalHubIds([])}
                className={cn(
                  'w-full text-left rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium transition-colors',
                  localHubIds.length === 0
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground'
                )}
              >
                {t('posts.catalogAllHubs')}
              </button>
              {hubGroups.map((group) => (
                <AccordionItem
                  key={group.id}
                  value={group.id}
                  className="border border-border/60 rounded-[var(--radius-md)] px-0 bg-surface-subtle"
                >
                  <AccordionTrigger className="px-4 py-3 hover:no-underline">
                    <span className="text-sm font-medium">
                      {group.name}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-wrap gap-2 pb-2 pt-1">
                      {(group.hubs ?? []).map((hub) => {
                        const isSelected = localHubIds.includes(hub.id);
                        return (
                          <motion.button
                            key={hub.id}
                            type="button"
                            onClick={() => toggleHub(hub.id)}
                            whileTap={{ scale: 0.97 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                            className={cn(
                              'rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium min-h-[40px] transition-colors duration-200',
                              'focus:outline-none focus:ring-2 focus:ring-primary/20',
                              isSelected
                                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                : 'bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground'
                            )}
                          >
                            {getHubDisplayName(hub, t)}
                          </motion.button>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </div>
          </Accordion>
        </FilterSection>
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button
          variant="ghost"
          className="flex-1"
          onClick={handleClearAll}
          disabled={activeFiltersCount === 0}
        >
          {t('home.filtersDrawer.resetFilters')}
        </Button>
        <Button className="flex-1" onClick={handleApply}>
          {t('home.filtersDrawer.applyFilters')}
        </Button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleClose} direction="bottom">
        <Drawer.Content
          className="h-[92vh] flex flex-col p-0 gap-0"
          hideCloseButton
          showHandle
        >
          {content}
        </Drawer.Content>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0 gap-0"
        hideCloseButton
      >
        {content}
      </SheetContent>
    </Sheet>
  );
}
