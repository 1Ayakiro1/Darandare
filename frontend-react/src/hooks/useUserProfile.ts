/**
 * React хуки для всех данных профиля пользователя
 * Используют оптимизированные RPC API
 */

import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryConstants'
import {
  getUserBlogs,
  getUserBlogsStats,
  getUserBlogsComplete,
  getUserDiscussions,
  getUserDiscussionsFormatted,
  getUserDiscussionsStats,
  getUserDiscussionsComplete,
  getUserProfileComplete,
  getUserProfileStats,
  type GetUserContentOptions
} from '@/api/user-profile'
import { useUserArticlesFormatted } from './useUserArticles'

// Блоги
export function useUserBlogs(
  userId: string | undefined,
  options: GetUserContentOptions = {}
) {
  const query = useQuery({
    queryKey: queryKeys.userBlogs(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      console.log('[useUserBlogs] Calling getUserBlogs with:', { userId, options });
      return getUserBlogs(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })

  // Логирование результатов через effect
  React.useEffect(() => {
    if (query.data) {
      console.log('[useUserBlogs] Success:', { 
        count: query.data.length, 
        blogs: query.data.map((b: any) => ({ id: b.id, name: b.name })) 
      });
    }
    if (query.error) {
      console.error('[useUserBlogs] Error:', query.error);
    }
  }, [query.data, query.error])

  return query
}

export function useUserBlogsStats(
  userId: string | undefined,
  realmId?: string | null,
  includeDrafts: boolean = false
) {
  return useQuery({
    queryKey: queryKeys.userBlogsStats(userId, realmId, includeDrafts),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserBlogsStats(userId, realmId, includeDrafts)
    },
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 минут
  })
}

export function useUserBlogsComplete(
  userId: string | undefined,
  options: GetUserContentOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userBlogsComplete(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserBlogsComplete(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

// Обсуждения
export function useUserDiscussions(
  userId: string | undefined,
  options: GetUserContentOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userDiscussions(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserDiscussions(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

export function useUserDiscussionsFormatted(
  userId: string | undefined,
  options: GetUserContentOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userDiscussionsFormatted(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserDiscussionsFormatted(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

export function useUserDiscussionsStats(
  userId: string | undefined,
  realmId?: string | null,
  includeDrafts: boolean = false
) {
  return useQuery({
    queryKey: queryKeys.userDiscussionsStats(userId, realmId, includeDrafts),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserDiscussionsStats(userId, realmId, includeDrafts)
    },
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 минут
  })
}

export function useUserDiscussionsComplete(
  userId: string | undefined,
  options: GetUserContentOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userDiscussionsComplete(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserDiscussionsComplete(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

// Единые функции для всего профиля
export function useUserProfileComplete(
  userId: string | undefined,
  options: GetUserContentOptions = {}
) {
  return useQuery({
    queryKey: queryKeys.userProfileComplete(userId, options),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserProfileComplete(userId, options)
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 минут
  })
}

export function useUserProfileStats(
  userId: string | undefined,
  realmId?: string | null,
  includeDrafts: boolean = false
) {
  return useQuery({
    queryKey: queryKeys.userProfileStats(userId, realmId, includeDrafts),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getUserProfileStats(userId, realmId, includeDrafts)
    },
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 минут
  })
}

// Удобные хуки для профиля (только опубликованные)
export function useProfileBlogs(
  userId: string | undefined,
  realmId?: string | null,
  limit = 50,
  offset = 0
) {
  return useUserBlogs(userId, {
    realmId,
    limit,
    offset,
    includeDrafts: false
  })
}

export function useProfileDiscussions(
  userId: string | undefined,
  realmId?: string | null,
  limit = 50,
  offset = 0
) {
  return useUserDiscussionsFormatted(userId, {
    realmId,
    limit,
    offset,
    includeDrafts: false
  })
}

export function useProfileStats(
  userId: string | undefined,
  realmId?: string | null
) {
  return useUserProfileStats(userId, realmId, false)
}

// Комбинированный хук для всех данных профиля
export function useProfileData(
  userId: string | undefined,
  realmId?: string | null
) {
  const articlesQuery = useUserArticlesFormatted(userId, {
    realmId,
    limit: 50,
    offset: 0,
    includeDrafts: false
  })

  const blogsQuery = useProfileBlogs(userId, realmId, 50, 0)
  const discussionsQuery = useProfileDiscussions(userId, realmId, 50, 0)
  const statsQuery = useProfileStats(userId, realmId)

  return {
    articles: articlesQuery,
    blogs: blogsQuery,
    discussions: discussionsQuery,
    stats: statsQuery,
    isLoading: articlesQuery.isLoading || blogsQuery.isLoading || discussionsQuery.isLoading || statsQuery.isLoading,
    isError: articlesQuery.isError || blogsQuery.isError || discussionsQuery.isError || statsQuery.isError,
    refetch: () => {
      articlesQuery.refetch()
      blogsQuery.refetch()
      discussionsQuery.refetch()
      statsQuery.refetch()
    }
  }
}
