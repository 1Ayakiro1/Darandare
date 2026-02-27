/**
 * API геймификации: получение и синхронизация experience, стриков
 * Таблица user_gamification имеет PK (user_id, realm_id) — данные по реалмам.
 */
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import { getRealms } from '@/api/realms'
import { DEFAULT_REALM_SLUG } from '@/lib/realms'

export interface GamificationData {
  experience: number
  streak_days: number
  best_streak: number
  last_activity_date: string | null
}

const DEFAULTS: GamificationData = {
  experience: 0,
  streak_days: 0,
  best_streak: 0,
  last_activity_date: null,
}

/**
 * Получить данные геймификации текущего пользователя для реалма.
 * Если записи нет — возвращаются значения по умолчанию (запись не создаётся).
 * @param realmId — UUID реалма; при null используется реалм по умолчанию (IT) для совместимости с getCurrentUser.
 */
export async function getGamification(realmId?: string | null): Promise<GamificationData> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return DEFAULTS

    let targetRealmId = realmId ?? null
    if (!targetRealmId) {
      const realms = await getRealms().catch(() => [])
      const defaultRealm = realms.find((r) => r.slug === DEFAULT_REALM_SLUG)
      targetRealmId = defaultRealm?.id ?? null
    }
    if (!targetRealmId) return DEFAULTS

    const { data, error } = await supabase
      .from('user_gamification')
      .select('experience, streak_days, best_streak, last_activity_date')
      .eq('user_id', user.id)
      .eq('realm_id', targetRealmId)
      .maybeSingle()

    if (error) {
      if (error.code === '42P01' || (error as any)?.message?.includes('does not exist')) {
        logger.debug('[getGamification] Table user_gamification not found, using defaults')
        return DEFAULTS
      }
      logger.warn('[getGamification] Error:', error)
      return DEFAULTS
    }

    if (!data) return DEFAULTS

    return {
      experience: Math.max(0, Number(data.experience ?? 0)),
      streak_days: Math.max(0, Number(data.streak_days ?? 0)),
      best_streak: Math.max(0, Number(data.best_streak ?? 0)),
      last_activity_date: data.last_activity_date ? String(data.last_activity_date) : null,
    }
  } catch (e) {
    logger.warn('[getGamification] Unexpected error:', e)
    return DEFAULTS
  }
}

/** UUID v4 pattern; used to avoid 400 from Supabase when realm_id is invalid. */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isValidRealmId(value: string | null): value is string {
  if (value == null || typeof value !== 'string' || value.trim() === '') return false
  return UUID_REGEX.test(value.trim())
}

/**
 * Синхронизировать данные геймификации (upsert) для текущего реалма.
 * Таблица user_gamification имеет PK (user_id, realm_id); без валидного realm_id upsert даёт 400.
 * Не вызывать upsert при realmId === null, пустой строке или не-UUID.
 * Вызывается после addExperience и других изменений в store.
 * @param realmId — UUID реалма (IT/Science/Life); при null, '' или не-UUID синхронизация не выполняется.
 */
export async function syncGamification(
  payload: {
    experience: number
    streak_days: number
    best_streak: number
    last_activity_date: string | null
  },
  realmId: string | null
): Promise<void> {
  if (!isValidRealmId(realmId)) return
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('user_gamification').upsert(
      {
        user_id: user.id,
        realm_id: realmId.trim(),
        experience: Math.max(0, Math.floor(payload.experience)),
        streak_days: Math.max(0, Math.floor(payload.streak_days)),
        best_streak: Math.max(0, Math.floor(payload.best_streak)),
        last_activity_date: payload.last_activity_date || null,
      },
      { onConflict: 'user_id,realm_id' }
    )

    if (error) {
      if (error.code === '42P01' || (error as any)?.message?.includes('does not exist')) {
        logger.debug('[syncGamification] Table user_gamification not found, skip')
        return
      }
      logger.warn('[syncGamification] Error:', error)
    }
  } catch (e) {
    logger.warn('[syncGamification] Unexpected error:', e)
  }
}
