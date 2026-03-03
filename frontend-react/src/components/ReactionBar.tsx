/**
 * Unified reaction bar — single source of truth for all reaction UI across the site.
 *
 * Used on article cards, post cards, discussion cards, article pages, discussion pages,
 * and comment cards. Any visual or behavioural changes here propagate to every surface.
 *
 * Key design decisions:
 * - Pills are compact (h-[30px]) with a subtle ring-based active state.
 * - The "+" picker button is shown inline when the user is authenticated.
 * - Reaction types are sourced from the `reaction_types` DB table via getGlobalReactionTypes().
 * - Backward compat: `reactionCounts` keys may be legacy emoji unicode strings (e.g. "🔥")
 *   from old comment reactions. These are normalised to their corresponding codes using the
 *   emoji field from `reaction_types`, so old data displays correctly alongside new.
 */
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SmilePlus } from 'lucide-react';
import { getGlobalReactionTypes, reactionTypesQueryOptions } from '@/api/reactions';
import type { ReactionType } from '@/types/reactions';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';

export interface ReactionBarProps {
  /** Current user's reaction code (or null). May be a legacy emoji unicode string. */
  userReaction: string | null;
  /** Per-code counts. Keys may be codes (e.g. "fire") or legacy emoji strings (e.g. "🔥"). */
  reactionCounts?: Record<string, number>;
  /** Called when user clicks a reaction pill or selects from picker. Always emits a code. */
  onReact: (code: string) => void;
  disabled?: boolean;
  /** Optional: restrict picker to these codes */
  allowedCodes?: string[];
  /** Optional: always show this reaction first (e.g. 'heart') */
  primaryReactionCode?: string;
  /** Show "+" picker button (default true). Pass false to hide for unauthenticated users. */
  showAddButton?: boolean;
  className?: string;
  /** When true and there are pills: pills on first row, then (add button + actions) on second row. Use for comment card so "Reply" sits next to add reaction below pills. */
  stackWhenPills?: boolean;
  /** Rendered after the add-reaction control when stackWhenPills; e.g. Reply button. */
  actions?: ReactNode;
}

/**
 * Emoji font stack for consistent cross-platform rendering.
 * Matches the font stack used in the legacy CommentCard reaction system.
 */
const EMOJI_FONT =
  "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', 'Twemoji Mozilla', sans-serif";

/**
 * Frontend category groups for the reaction picker.
 * Grouped by feel rather than a DB column to avoid schema churn.
 */
const PICKER_CATEGORIES: { label: string; codes: string[] }[] = [
  { label: 'Common', codes: ['like', 'dislike', 'heart', 'think'] },
  { label: 'Hype', codes: ['fire', 'celebrate'] },
];

function ReactionPicker({
  types,
  onSelect,
  disabled,
}: {
  types: ReactionType[];
  onSelect: (code: string) => void;
  disabled?: boolean;
}) {
  const byCode = Object.fromEntries(types.map((r) => [r.code, r]));

  return (
    <div className="p-2 space-y-1.5">
      {PICKER_CATEGORIES.map((cat) => {
        const catTypes = cat.codes.map((c) => byCode[c]).filter(Boolean);
        if (!catTypes.length) return null;
        return (
          <div key={cat.label}>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60 px-1 mb-1">
              {cat.label}
            </p>
            <div className="grid grid-cols-6 gap-px">
              {catTypes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={disabled}
                  className="flex items-center justify-center size-10 rounded-[var(--radius-sm)] hover:bg-accent active:scale-90 transition-all duration-100 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  onClick={() => onSelect(r.code)}
                  aria-label={`React with ${r.label}`}
                  title={r.label}
                >
                  <span
                    className="text-[22px] leading-[0] pt-[2px] select-none"
                    role="img"
                    aria-label={r.label}
                    style={{ fontFamily: EMOJI_FONT }}
                  >
                    {r.emoji}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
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
  stackWhenPills = false,
  actions,
}: ReactionBarProps) {
  const { t } = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const { data: types = [] } = useQuery({
    queryKey: ['global-reaction-types'],
    queryFn: getGlobalReactionTypes,
    ...reactionTypesQueryOptions,
  });

  // Build emoji→code map for legacy data normalisation
  const emojiToCode = Object.fromEntries(types.map((r) => [r.emoji, r.code]));

  /**
   * Normalise reactionCounts: merge emoji-keyed entries into their code equivalents.
   * e.g. { "🔥": 2, "fire": 1 } → { "fire": 3 }
   */
  const normalisedCounts: Record<string, number> = {};
  for (const [key, count] of Object.entries(reactionCounts)) {
    const code = emojiToCode[key] ?? key; // if key is an emoji, map to code; else keep as-is
    normalisedCounts[code] = (normalisedCounts[code] ?? 0) + count;
  }

  /** Normalise userReaction: convert legacy emoji to code */
  const normalisedUserReaction: string | null = userReaction
    ? (emojiToCode[userReaction] ?? userReaction)
    : null;

  const filtered: ReactionType[] = allowedCodes?.length
    ? types.filter((r) => allowedCodes.includes(r.code))
    : types;

  const displayTypes: ReactionType[] = primaryReactionCode
    ? (() => {
        const primary = filtered.find((r) => r.code === primaryReactionCode);
        const rest = filtered.filter((r) => r.code !== primaryReactionCode);
        return primary ? [primary, ...rest] : rest;
      })()
    : filtered;

  // Pills: show types with count > 0, or the primary type (always visible)
  const pills = displayTypes.filter(
    (r) =>
      (normalisedCounts[r.code] ?? 0) > 0 ||
      (primaryReactionCode != null && r.code === primaryReactionCode)
  );

  const handlePickerSelect = (code: string) => {
    onReact(code);
    setPickerOpen(false);
  };

  const hasPills = pills.length > 0;

  const pillsRow = (
    <div className="flex flex-wrap items-center gap-1.5">
      {pills.map((r) => {
        const count = normalisedCounts[r.code] ?? 0;
        const isActive = normalisedUserReaction === r.code;
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => onReact(r.code)}
            disabled={disabled}
            className={cn(
              'inline-flex items-center gap-1.5 h-[30px] px-2 rounded-[var(--radius-sm)] text-sm transition-all duration-100 select-none cursor-pointer active:scale-95',
              'disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isActive
                ? 'bg-primary/[0.08] ring-1 ring-primary/20 text-foreground'
                : 'bg-secondary/80 text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
            aria-label={isActive ? `Remove ${r.label} reaction` : `Add ${r.label} reaction`}
            aria-pressed={isActive}
          >
            <span
              className="text-[17px] leading-[0] pt-[2px]"
              role="img"
              aria-label={r.label}
              style={{ fontFamily: EMOJI_FONT }}
            >
              {r.emoji}
            </span>
            {count > 0 && (
              <span className="tabular-nums text-xs font-medium leading-none">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const addButton = showAddButton && !disabled && (
    <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
      <PopoverTrigger asChild>
        {hasPills ? (
          <button
            type="button"
            className="inline-flex items-center justify-center size-[30px] rounded-[var(--radius-sm)] border border-dashed border-border/80 text-muted-foreground/40 hover:bg-secondary hover:text-muted-foreground hover:border-border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('common.addReaction')}
          >
            <SmilePlus className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] sm:text-xs text-muted-foreground/60 hover:text-foreground hover:bg-accent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('common.addReaction')}
          >
            <SmilePlus className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">{t('article.react')}</span>
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-0 rounded-[var(--radius-md)] shadow-lg"
        sideOffset={6}
      >
        <ReactionPicker
          types={displayTypes}
          onSelect={handlePickerSelect}
          disabled={disabled}
        />
      </PopoverContent>
    </Popover>
  );

  if (stackWhenPills) {
    const hasActions = actions != null && actions !== false;
    return (
      <div
        className={cn('flex flex-col gap-1.5', className)}
        role="group"
        aria-label="Reactions"
      >
        {hasPills ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {pillsRow}
              {addButton}
            </div>
            {hasActions && (
              <div className="flex flex-wrap items-center gap-1">{actions}</div>
            )}
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-1">
            {addButton}
            {hasActions && actions}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn('flex flex-wrap items-center gap-1.5', className)}
      role="group"
      aria-label="Reactions"
    >
      {pillsRow}
      {addButton}
    </div>
  );
}
