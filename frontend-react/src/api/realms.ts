/**
 * Realms API: fetch realm id/slug list for scoping queries.
 */
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import type { RealmSlug } from '@/lib/realms'

export interface RealmRow {
  id: string
  slug: string
}

export async function getRealms(): Promise<RealmRow[]> {
  const { data, error } = await supabase
    .from('realms')
    .select('id, slug')
    .order('sort_order', { ascending: true })

  if (error) {
    logger.error('[realms] getRealms', error)
    throw error
  }

  return (data ?? []).map((r) => ({ id: String(r.id), slug: String(r.slug) }))
}
