/**
 * Reactions API: reaction types catalog and helpers (Phase 1: global only)
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type { ReactionType } from '@/types/reactions';

const STALE_TIME = 10 * 60 * 1000;
const GC_TIME = 30 * 60 * 1000;

/** Fetch global reaction types for UI (emoji bar) */
export async function getGlobalReactionTypes(): Promise<ReactionType[]> {
  const { data, error } = await supabase
    .from('reaction_types')
    .select('id, code, emoji, label, scope, sort_order')
    .eq('scope', 'global')
    .order('sort_order', { ascending: true });

  if (error) {
    logger.error('[reactions] getGlobalReactionTypes', error);
    throw error;
  }

  return (data || []).map((r) => ({
    id: String(r.id),
    code: r.code,
    emoji: r.emoji,
    label: r.label,
    scope: r.scope as 'global' | 'hub' | 'premium',
    sort_order: r.sort_order,
  }));
}

export const reactionTypesQueryOptions = {
  staleTime: STALE_TIME,
  gcTime: GC_TIME,
} as const;
