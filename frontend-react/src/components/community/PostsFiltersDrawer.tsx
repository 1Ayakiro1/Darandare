/**
 * Filter drawer for the Posts page.
 * Matches the style of the Articles FiltersDrawer.
 * - Drawer on mobile, Sheet on desktop
 * - Animated chips for sort
 * - Accordion for tags
 */
import { useCallback, useEffect, useState, useMemo } from 'react';
import { Funnel, Tag, X } from '@phosphor-icons/react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { MOBILE_BREAKPOINT } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import type { PostSortOption } from '@/types/post';

interface PostsFiltersDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sort: PostSortOption;
  selectedTag: string | null;
  allTags: string[];
  onApply: (filters: { sort: PostSortOption; tag: string | null }) => void;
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
          layoutId="posts-filter-sort-pill"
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
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-bold">
            {badge}
          </Badge>
        )}
      </div>
      {children}
    </div>
  );
}

export function PostsFiltersDrawer({
  open,
  onOpenChange,
  sort: initialSort,
  selectedTag: initialTag,
  allTags,
  onApply,
  onClear,
}: PostsFiltersDrawerProps) {
  const { t } = useTranslation();
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);

  const [localSort, setLocalSort] = useState<PostSortOption>(initialSort);
  const [localTags, setLocalTags] = useState<string[]>(initialTag ? [initialTag] : []);
  const [tagInput, setTagInput] = useState('');
  const [accordionOpen, setAccordionOpen] = useState<string | undefined>(undefined);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (localSort !== 'newest') count++;
    if (localTags.length > 0) count++;
    return count;
  }, [localSort, localTags]);

  const resetLocalState = useCallback(() => {
    setLocalSort(initialSort);
    setLocalTags(initialTag ? [initialTag] : []);
    setTagInput('');
  }, [initialSort, initialTag]);

  useEffect(() => {
    if (open) resetLocalState();
  }, [open, resetLocalState]);

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetLocalState();
      setAccordionOpen(undefined);
    }
    onOpenChange(nextOpen);
  };

  const handleAddTag = () => {
    const value = tagInput.trim();
    if (!value) return;
    if (!localTags.includes(value)) {
      setLocalTags([...localTags, value]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    setLocalTags(localTags.filter((item) => item !== tag));
  };

  const handleApply = () => {
    onApply({
      sort: localSort,
      tag: localTags.length > 0 ? localTags[0] : null,
    });
    onOpenChange(false);
  };

  const handleClearAll = () => {
    setLocalSort('newest');
    setLocalTags([]);
    onClear();
    onOpenChange(false);
  };

  const sortOptions: { label: string; value: PostSortOption }[] = [
    { label: t('posts.sort.newest'), value: 'newest' },
    { label: t('posts.sort.popular'), value: 'popular' },
    { label: t('posts.sort.discussed'), value: 'discussed' },
  ];

  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Funnel size={20} className="text-muted-foreground shrink-0" />
          <h2 className="text-lg font-semibold truncate">
            {t('common.filters')}{' '}
            {activeFiltersCount > 0 && `(${activeFiltersCount})`}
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

      {/* Content */}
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

        {/* Tags */}
        <Accordion
          type="single"
          value={accordionOpen}
          onValueChange={setAccordionOpen}
          collapsible
          className="space-y-3"
        >
          <AccordionItem
            value="tags"
            className="border border-border/60 rounded-[var(--radius-md)] px-4 bg-surface-subtle"
          >
            <AccordionTrigger className="py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">{t('home.tags.title')}</span>
                {localTags.length > 0 && (
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                    {localTags.length}
                  </Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-2">
                {/* Tag input */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {t('home.tags.title')}
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder={t('home.filtersDrawer.addCustomTag')}
                      className="h-10 flex-1"
                    />
                    <Button
                      variant="outline"
                      onClick={handleAddTag}
                      className="h-10 px-4"
                    >
                      {t('home.filtersDrawer.add')}
                    </Button>
                  </div>
                </div>

                {/* Selected tags */}
                {localTags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {localTags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold bg-primary/5 text-primary hover:bg-primary/10 pr-1.5 gap-1 transition-colors"
                        onClick={() => handleRemoveTag(tag)}
                      >
                        {tag}
                        <X className="w-3 h-3" />
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Quick pick */}
                {allTags.length > 0 && (
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      {t('home.filtersDrawer.quickPick')}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {allTags.slice(0, 12).map((tag) => {
                        const isSelected = localTags.includes(tag);
                        return (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className={cn(
                              'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                              isSelected
                                ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                                : 'bg-primary/5 text-primary hover:bg-primary/10'
                            )}
                            onClick={() =>
                              setLocalTags((prev) =>
                                prev.includes(tag)
                                  ? prev.filter((t_) => t_ !== tag)
                                  : [...prev, tag]
                              )
                            }
                          >
                            {tag}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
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
