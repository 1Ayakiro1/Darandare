/**
 * React хуки для работы со статьями пользователя
 * Используют оптимизированный RPC API через Supabase MCP
 */

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryConstants'
import { 
  getUserArticles, 
  getUserArticlesStats, 
  getUserArticlesComplete,
  getUserArticlesFormatted,
  type GetUserArticlesOptions
} from '@/api/user-articles'

/**
 * Получить статьи пользователя
 */
export function useUserArticles(
  userId: string | undefined,
  options: GetUserArticlesOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userArticles(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserArticles(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

/**
 * Получить статьи пользователя в стандартном формате Article
 */
export function useUserArticlesFormatted(
  userId: string | undefined,
  options: GetUserArticlesOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userArticlesFormatted(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserArticlesFormatted(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

/**
 * Получить статистику статей пользователя
 */
export function useUserArticlesStats(
  userId: string | undefined,
  realmId?: string | null,
  includeDrafts: boolean = false
) {
  return useQuery({
    queryKey: queryKeys.userArticlesStats(userId, realmId, includeDrafts),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserArticlesStats(userId, realmId, includeDrafts)
    },
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 минут
  })
}

/**
 * Получить полную информацию о статьях пользователя (статьи + статистика)
 */
export function useUserArticlesComplete(
  userId: string | undefined,
  options: GetUserArticlesOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userArticlesComplete(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserArticlesComplete(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

/**
 * Получить статьи для профиля пользователя (только опубликованные)
 */
export function useProfileArticles(
  userId: string | undefined,
  realmId?: string | null,
  limit = 50,
  offset = 0
) {
  return useUserArticlesFormatted(userId, {
    realmId,
    limit,
    offset,
    includeDrafts: false
  })
}

/**
 * Получить черновики пользователя
 */
export function useUserDrafts(
  userId: string | undefined,
  realmId?: string | null,
  limit = 50,
  offset = 0
) {
  return useUserArticlesFormatted(userId, {
    realmId,
    limit,
    offset,
    includeDrafts: true
  })
}
