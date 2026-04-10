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
import { Smiley } from '@phosphor-icons/react';
import { getGlobalReactionTypes, reactionTypesQueryOptions } from '@/api/reactions';
import { ReactionIcon } from '@/components/ReactionIcon';
import type { ReactionType } from '@/types/reactions';
import type { User } from '@/types/user';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';

export interface ReactionBarProps {
  /** Currently authenticated user (optional - when not provided, reactions are disabled) */
  user?: User | null
  /** Current reaction of this user (null = no reaction) */
  userReaction: string | null
  /** Reaction counts object: { emoji: count } */
  reactionCounts: Record<string, number>
  /** Callback when user selects a reaction */
  onReact: (code: string) => void
  /** Disable the entire bar (loading state) */
  disabled?: boolean
  /** Show the "add reaction" button? Defaults to true when user is provided */
  showAddButton?: boolean
  /** Optional: restrict picker to these codes */
  allowedCodes?: string[];
  /** Optional: always show this reaction first (e.g. 'heart') */
  primaryReactionCode?: string;
  className?: string;
  /** When true and there are pills: pills on first row, then (add button + actions) on second row. Use for comment card so "Reply" sits next to add reaction below pills. */
  stackWhenPills?: boolean;
  /** Rendered after the add-reaction control when stackWhenPills; e.g. Reply button. */
  actions?: ReactNode;
}

/** Fallback emoji when reaction_types not yet loaded — ensures pills show immediately after API returns */
const FALLBACK_EMOJI: Record<string, string> = {
  like: '👍',
  dislike: '👎',
  heart: '❤️',
  fire: '🔥',
  think: '🤔',
  celebrate: '🎉',
  clap: '👏',
  wow: '😮',
  laugh: '😂',
  sad: '😢',
  mindblown: '🤯',
  eyes: '👀',
  star: '⭐',
  idea: '💡',
  check: '✅',
  question: '❓',
  rocket: '🚀',
  nerd: '🤓',
  coffee: '☕',
  warning: '⚠️',
};

/**
 * Frontend category groups for the reaction picker.
 * Grouped by feel rather than a DB column to avoid schema churn.
 */
const PICKER_CATEGORIES: { labelKey: string; codes: string[] }[] = [
  {
    labelKey: 'reactions.categories.common',
    codes: ['like', 'dislike', 'heart', 'clap', 'laugh', 'wow', 'think', 'sad'],
  },
  {
    labelKey: 'reactions.categories.hype',
    codes: ['fire', 'celebrate', 'rocket', 'star', 'mindblown'],
  },
  {
    labelKey: 'reactions.categories.signals',
    codes: ['eyes', 'check', 'question', 'idea', 'warning', 'nerd', 'coffee'],
  },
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
  const { t } = useTranslation();
  const byCode = Object.fromEntries(types.map((r) => [r.code, r]));

  return (
    <div className="p-2 space-y-1.5">
      {PICKER_CATEGORIES.map((cat) => {
        const catTypes = cat.codes.map((c) => byCode[c]).filter(Boolean);
        if (!catTypes.length) return null;
        return (
          <div key={cat.labelKey}>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60 px-1 mb-1">
              {t(cat.labelKey)}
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
                  <ReactionIcon code={r.code} size={22} decorative fallbackEmoji={r.emoji} />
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
    // Reaction types change rarely, but when they do (like now with new emojis),
    // we want the UI to pick them up immediately even if there is cached data.
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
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

  // Pills: show types with count > 0, or the primary type (always visible).
  // Also include codes from reactionCounts that have count > 0 but aren't in displayTypes yet
  // (e.g. when reaction_types still loading) — use fallback emoji so UI updates immediately.
  const pillsFromTypes = displayTypes.filter((r) => {
    const count = normalisedCounts[r.code] ?? 0;
    return (
      count > 0 ||
      (primaryReactionCode != null && r.code === primaryReactionCode) ||
      (normalisedUserReaction != null && r.code === normalisedUserReaction)
    );
  });

  const codesWithCount = Object.keys(normalisedCounts).filter((code) => (normalisedCounts[code] ?? 0) > 0);
  // Ensure the current user's reaction is always visible as a pill, even if its count is 0
  if (normalisedUserReaction && !codesWithCount.includes(normalisedUserReaction)) {
    codesWithCount.push(normalisedUserReaction);
  }
  const codesInPills = new Set(pillsFromTypes.map((r) => r.code));
  const extraPills: ReactionType[] = codesWithCount
    .filter((code) => !codesInPills.has(code))
    .map((code) => ({
      id: `fallback-${code}`,
      code,
      emoji: FALLBACK_EMOJI[code] ?? '❓',
      label: code,
      scope: 'global' as const,
      sort_order: 0,
    }));
  const pills = [...pillsFromTypes, ...extraPills];

  const handlePickerSelect = (code: string) => {
    onReact(code);
    setPickerOpen(false);
  };

  const hasPills = pills.length > 0;

  const pillsRow = (
    <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {pills.map((r) => {
        const count = normalisedCounts[r.code] ?? 0;
        const isActive = normalisedUserReaction === r.code;
        return (
          <button
            key={r.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReact(r.code)
            }}
            disabled={disabled}
            className={cn(
              'inline-flex items-center gap-1.5 h-[30px] px-2 rounded-[var(--radius-sm)] text-sm transition-all duration-100 select-none cursor-pointer active:scale-95',
              'disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isActive
                ? 'bg-primary/5 ring-1 ring-primary/20 text-foreground'
                : 'bg-secondary/60 text-muted-foreground hover:bg-secondary/80 hover:text-foreground'
            )}
            aria-label={isActive ? `Remove ${r.label} reaction` : `Add ${r.label} reaction`}
            aria-pressed={isActive}
          >
            <ReactionIcon code={r.code} size={17} decorative fallbackEmoji={r.emoji} />
            {count > 0 && (
              <span className="tabular-nums text-xs font-medium leading-none">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const replyLikeButtonClass =
    'inline-flex items-center justify-center whitespace-nowrap ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] active:opacity-90 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-7 gap-1 px-2 rounded-[var(--radius-sm)] text-[11px] sm:text-xs font-normal text-muted-foreground/60 hover:text-foreground hover:bg-accent transition-colors shrink-0';
  const addButton = showAddButton && !disabled && (
    <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
      <PopoverTrigger asChild>
        <button
            type="button"
            className={cn(
              stackWhenPills && !hasPills
                ? replyLikeButtonClass
                : 'inline-flex items-center justify-center size-[30px] rounded-[var(--radius-sm)] border border-dashed border-border/80 text-muted-foreground/40 hover:bg-secondary hover:text-muted-foreground hover:border-border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            )}
            aria-label={t('common.addReaction')}
          >
            <Smiley size={14} aria-hidden />
            {stackWhenPills && !hasPills && (
              <span className="hidden sm:inline">{t('common.reactAction')}</span>
            )}
          </button>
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
        onClick={(e) => e.stopPropagation()}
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
      onClick={(e) => e.stopPropagation()}
    >
      {hasPills && pillsRow}
      {addButton}
    </div>
  );
}
