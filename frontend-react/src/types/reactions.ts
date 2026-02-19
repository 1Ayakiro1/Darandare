/**
 * Reaction types (Phase 1: global emoji; Phase 2: hub; Phase 3: premium)
 */
export interface ReactionType {
  id: string;
  code: string;
  emoji: string;
  label: string;
  scope: 'global' | 'hub' | 'premium';
  sort_order: number;
}

/** Phase 1: global reaction codes. Phase 2/3: extend via reaction_types. */
export type GlobalReactionCode =
  | 'like'
  | 'dislike'
  | 'fire'
  | 'heart'
  | 'think'
  | 'celebrate';

export const GLOBAL_REACTION_CODES: GlobalReactionCode[] = [
  'like',
  'dislike',
  'fire',
  'heart',
  'think',
  'celebrate',
];
