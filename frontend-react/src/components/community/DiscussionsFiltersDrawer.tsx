/**
 * Filter drawer for the Discussions page.
 * Matches the pattern from Articles FiltersDrawer.
 */
import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import type { DiscussionType, DiscussionSortOption } from '@/types/discussion';

interface DiscussionsFiltersDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sort: DiscussionSortOption;
  typeFilter: DiscussionType | 'all';
  selectedTag: string | null;
  allTags: string[];
  onApply: (filters: {
    sort: DiscussionSortOption;
    type: DiscussionType | 'all';
    tag: string | null;
  }) => void;
  onClear: () => void;
}

const TYPE_FILTERS: { value: DiscussionType | 'all'; labelKey: string }[] = [
  { value: 'all', labelKey: 'discussions.filter.all' },
  { value: 'question', labelKey: 'discussions.filter.questions' },
  { value: 'discussion', labelKey: 'discussions.filter.discussions' },
  { value: 'poll', labelKey: 'discussions.filter.polls' },
];

const SORT_OPTIONS: { value: DiscussionSortOption; labelKey: string }[] = [
  { value: 'newest', labelKey: 'discussions.sort.newest' },
  { value: 'active', labelKey: 'discussions.sort.active' },
  { value: 'popular', labelKey: 'discussions.sort.popular' },
  { value: 'unanswered', labelKey: 'discussions.sort.unanswered' },
];

export function DiscussionsFiltersDrawer({
  open,
  onOpenChange,
  sort: initialSort,
  typeFilter: initialType,
  selectedTag: initialTag,
  allTags,
  onApply,
  onClear,
}: DiscussionsFiltersDrawerProps) {
  const { t } = useTranslation();
  const [sort, setSort] = useState(initialSort);
  const [typeFilter, setTypeFilter] = useState(initialType);
  const [tag, setTag] = useState(initialTag);

  const handleApply = () => {
    onApply({ sort, type: typeFilter, tag });
    onOpenChange(false);
  };

  const handleClear = () => {
    setSort('newest');
    setTypeFilter('all');
    setTag(null);
    onClear();
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[400px] flex flex-col">
        <SheetHeader>
          <SheetTitle>{t('common.filters')}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto space-y-6 py-4">
          {/* Type */}
          <div className="space-y-3">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
              {t('discussions.filters.type')}
            </Label>
            <div className="flex flex-wrap gap-2">
              {TYPE_FILTERS.map((opt) => (
                <Badge
                  key={opt.value}
                  variant="secondary"
                  className={cn(
                    'cursor-pointer text-xs px-3 py-1.5 transition-colors',
                    typeFilter === opt.value
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-surface-hover text-foreground hover:bg-surface-hover/80'
                  )}
                  onClick={() => setTypeFilter(opt.value)}
                >
                  {t(opt.labelKey)}
                </Badge>
              ))}
            </div>
          </div>

          {/* Sort */}
          <div className="space-y-3">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
              {t('common.sortBy')}
            </Label>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((opt) => (
                <Badge
                  key={opt.value}
                  variant="secondary"
                  className={cn(
                    'cursor-pointer text-xs px-3 py-1.5 transition-colors',
                    sort === opt.value
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-surface-hover text-foreground hover:bg-surface-hover/80'
                  )}
                  onClick={() => setSort(opt.value)}
                >
                  {t(opt.labelKey)}
                </Badge>
              ))}
            </div>
          </div>

          {/* Tags */}
          {allTags.length > 0 && (
            <div className="space-y-3">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                {t('home.tags.title')}
              </Label>
              <div className="flex flex-wrap gap-2">
                {allTags.map((t_tag) => (
                  <Badge
                    key={t_tag}
                    variant="secondary"
                    className={cn(
                      'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                      tag === t_tag
                        ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                        : 'bg-primary/10 text-primary hover:bg-primary/15'
                    )}
                    onClick={() => setTag(tag === t_tag ? null : t_tag)}
                    aria-pressed={tag === t_tag}
                  >
                    {t_tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <SheetFooter className="flex-row gap-2 border-t pt-4">
          <Button variant="outline" onClick={handleClear} className="flex-1">
            {t('common.reset')}
          </Button>
          <Button onClick={handleApply} className="flex-1">
            {t('common.apply')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
