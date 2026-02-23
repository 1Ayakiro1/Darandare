/**
 * Reaction bar: row of emoji reactions (Phase 1 global types). Toggle on click; show counts.
 * Optional "+" button opens picker. primaryReactionCode keeps one reaction (e.g. heart) first for comments.
 * Touch targets min 44px; aria-label from reaction type.
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { getGlobalReactionTypes, reactionTypesQueryOptions } from '@/api/reactions';
import type { ReactionType } from '@/types/reactions';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';

export interface ReactionBarProps {
  /** Current user's reaction code (or null) */
  userReaction: string | null;
  /** Per-code counts (e.g. { like: 5, fire: 2 }) */
  reactionCounts?: Record<string, number>;
  /** Called when user clicks a reaction (toggle) */
  onReact: (code: string) => void;
  disabled?: boolean;
  /** Optional: restrict to these codes (e.g. ['like', 'dislike'] for posts) */
  allowedCodes?: string[];
  /** Optional: show this reaction first and always (e.g. 'heart' for comments) */
  primaryReactionCode?: string;
  /** Show "+" add-reaction button (default true) */
  showAddButton?: boolean;
  className?: string;
}

function ReactionPicker({
  types,
  onSelect,
  disabled,
}: {
  types: ReactionType[];
  onSelect: (code: string) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className="grid grid-cols-5 gap-1.5 max-h-[200px] overflow-y-auto p-0.5"
      role="listbox"
      aria-label="Reaction picker"
    >
      {types.map((r) => (
        <button
          key={r.id}
          type="button"
          role="option"
          disabled={disabled}
          className={cn(
            'flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[var(--radius-md)]',
            'text-lg transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          )}
          onClick={() => onSelect(r.code)}
          aria-label={r.label}
          title={r.label}
        >
          {r.emoji}
        </button>
      ))}
    </div>
  );
}

export function ReactionBar({
  userReaction,
  reactionCounts = {},
  onReact,
  disabled,
  allowedCodes,
  primaryReactionCode,
  showAddButton = true,
  className,
}: ReactionBarProps) {
  const { t } = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const { data: types = [] } = useQuery({
    queryKey: ['global-reaction-types'],
    queryFn: getGlobalReactionTypes,
    ...reactionTypesQueryOptions,
  });

  const filtered: ReactionType[] = allowedCodes?.length
    ? types.filter((r) => allowedCodes.includes(r.code))
    : types;

  // Order: primary first (if set), then the rest by sort_order
  const displayTypes: ReactionType[] = primaryReactionCode
    ? (() => {
        const primary = filtered.find((r) => r.code === primaryReactionCode);
        const rest = filtered.filter((r) => r.code !== primaryReactionCode);
        return primary ? [primary, ...rest] : rest;
      })()
    : filtered;

  // Pills: show types that have count > 0, or the primary (always show primary even at 0)
  const pills = displayTypes.filter(
    (r) =>
      (reactionCounts[r.code] ?? 0) > 0 ||
      (primaryReactionCode != null && r.code === primaryReactionCode)
  );

  const handlePickerSelect = (code: string) => {
    onReact(code);
    setPickerOpen(false);
  };

  const pillBase =
    'inline-flex items-center justify-center gap-1.5 h-8 min-w-[2rem] px-2.5 rounded-[var(--radius-md)] text-xs sm:text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';
  const touchWrapper = 'flex items-center justify-center min-h-[44px] min-w-[44px]';

  return (
    <div
      className={cn('flex items-center gap-2 flex-wrap', className)}
      role="group"
      aria-label="Reactions"
    >
      <TooltipProvider delayDuration={300}>
        {pills.map((r) => {
          const count = reactionCounts[r.code] ?? 0;
          const isActive = userReaction === r.code;
          return (
            <span key={r.id} className={touchWrapper}>
              <button
                type="button"
                className={cn(
                  pillBase,
                  isActive
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'bg-muted hover:bg-muted/80 border border-transparent'
                )}
                onClick={() => onReact(r.code)}
                disabled={disabled}
                aria-label={r.label}
                aria-pressed={isActive}
              >
                <span className="text-base leading-none" aria-hidden>
                  {r.emoji}
                </span>
                {count > 0 && <span>{count}</span>}
              </button>
            </span>
          );
        })}

        {showAddButton && !disabled && (
          <span className={touchWrapper}>
            <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        pillBase,
                        'shrink-0 px-2.5 bg-muted hover:bg-muted/80 border border-transparent data-[state=open]:bg-muted/90 data-[state=open]:ring-2 data-[state=open]:ring-ring/50'
                      )}
                      aria-label={t('common.addReaction')}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {t('common.addReaction')}
                </TooltipContent>
              </Tooltip>
              <PopoverContent
              side="top"
              align="start"
              sideOffset={6}
              className="p-2 w-auto"
            >
              <ReactionPicker
                types={displayTypes}
                onSelect={handlePickerSelect}
                disabled={disabled}
              />
            </PopoverContent>
            </Popover>
          </span>
        )}
      </TooltipProvider>
    </div>
  );
}
