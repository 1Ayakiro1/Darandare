import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'

export interface Profile {
  id: string
  username: string
  nickname: string
  avatar_url?: string | null
}

/**
 * Search profiles by username or nickname
 */
export async function searchProfilesByTag(query: string): Promise<Profile[]> {
  if (!query.trim()) return []

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, nickname, avatar_url')
      .or(`username.ilike.%${query}%,nickname.ilike.%${query}%`)
      .limit(20)

    if (error) {
      logger.error('[search] searchProfilesByTag error:', error)
      throw error
    }

    return (data || []) as Profile[]
  } catch (error) {
    logger.error('[search] searchProfilesByTag failed:', error)
    return []
  }
}
