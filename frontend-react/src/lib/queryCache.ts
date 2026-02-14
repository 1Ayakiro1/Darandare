/**
 * Персистентное кэширование для TanStack Query
 * Сохраняет кэш в localStorage и восстанавливает при перезагрузке страницы
 */
import { QueryClient } from '@tanstack/react-query'
import { logger } from './logger'

const CACHE_KEY = 'react-query-cache'
const CACHE_VERSION = '1.2.0' // Bumped again — clear stale deleted articles from persistent cache
const MAX_CACHE_AGE = 24 * 60 * 60 * 1000 // 24 часа

interface CacheEntry {
  version: string
  timestamp: number
  data: any
}

/**
 * Сохранить кэш в localStorage
 */
export function persistCache(queryClient: QueryClient) {
  try {
    const cache = queryClient.getQueryCache().getAll()
    const cacheData: Record<string, any> = {}

    cache.forEach((query) => {
      const queryKey = JSON.stringify(query.queryKey)
      const state = query.state

      // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Исключаем bookmark queries из персистентного кеша
      // чтобы они всегда обновлялись с сервера при перезагрузке страницы
      const keyArray = query.queryKey as any[]
      if (keyArray && keyArray[0] === 'bookmark') {
        // Пропускаем bookmark queries - они должны всегда обновляться с сервера
        return
      }

      // Сохраняем только успешные запросы с данными
      if (state.status === 'success' && state.data !== undefined) {
        // Пропускаем большие объекты (например, изображения)
        const dataSize = JSON.stringify(state.data).length
        if (dataSize > 5 * 1024 * 1024) {
          // Пропускаем объекты больше 5MB
          return
        }

        cacheData[queryKey] = {
          data: state.data,
          dataUpdatedAt: state.dataUpdatedAt,
          status: state.status,
        }
      }
    })

    const cacheEntry: CacheEntry = {
      version: CACHE_VERSION,
      timestamp: Date.now(),
      data: cacheData,
    }

    const serialized = JSON.stringify(cacheEntry)
    
    // Проверяем размер перед сохранением (localStorage ограничен ~5-10MB)
    if (serialized.length > 4 * 1024 * 1024) {
      logger.warn('[QueryCache] Cache too large, skipping persistence')
      return
    }

    localStorage.setItem(CACHE_KEY, serialized)
  } catch (error) {
    // Ошибка может быть из-за переполнения localStorage или других проблем
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      logger.warn('[QueryCache] localStorage quota exceeded, clearing old cache')
      clearCache()
    } else {
      logger.warn('[QueryCache] Failed to persist cache:', error)
    }
  }
}

/**
 * Восстановить кэш из localStorage
 */
export function restoreCache(queryClient: QueryClient) {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (!cached) return

    const cacheEntry: CacheEntry = JSON.parse(cached)

    // Проверяем версию и возраст кэша
    if (cacheEntry.version !== CACHE_VERSION) {
      logger.debug('[QueryCache] Cache version mismatch, clearing cache')
      localStorage.removeItem(CACHE_KEY)
      return
    }

    const cacheAge = Date.now() - cacheEntry.timestamp
    if (cacheAge > MAX_CACHE_AGE) {
      logger.debug('[QueryCache] Cache too old, clearing cache')
      localStorage.removeItem(CACHE_KEY)
      return
    }

    // Восстанавливаем кэш
    let restoredCount = 0
    Object.entries(cacheEntry.data).forEach(([queryKey, queryState]) => {
      try {
        const key = JSON.parse(queryKey)
        
        // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Исключаем bookmark queries из восстановления
        // чтобы они всегда обновлялись с сервера при перезагрузке страницы
        if (Array.isArray(key) && key[0] === 'bookmark') {
          // Пропускаем bookmark queries - они должны всегда обновляться с сервера
          return
        }
        
        if (queryState && typeof queryState === 'object' && 'data' in queryState && 'dataUpdatedAt' in queryState) {
          const updatedAt = typeof queryState.dataUpdatedAt === 'number' ? queryState.dataUpdatedAt : undefined
          queryClient.setQueryData(key, queryState.data, {
            updatedAt,
          })
        }
        restoredCount++
      } catch (error) {
        logger.warn('[QueryCache] Failed to restore query:', queryKey, error)
      }
    })

    if (restoredCount > 0) {
      logger.debug(`[QueryCache] Restored ${restoredCount} queries from cache`)
    }
  } catch (error) {
    logger.warn('[QueryCache] Failed to restore cache:', error)
    localStorage.removeItem(CACHE_KEY)
  }
}

/**
 * Очистить кэш
 */
export function clearCache() {
  try {
    localStorage.removeItem(CACHE_KEY)
  } catch (error) {
    logger.warn('[QueryCache] Failed to clear cache:', error)
  }
}

/**
 * Удалить конкретные query ключи из персистентного кэша.
 * Используется после invalidateQueries / removeQueries чтобы
 * при следующей загрузке страницы данные загружались с сервера.
 */
export function removeFromPersistentCache(...queryKeyPrefixes: string[]) {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (!cached) return

    const cacheEntry: CacheEntry = JSON.parse(cached)
    let removed = 0

    Object.keys(cacheEntry.data).forEach((key) => {
      try {
        const parsed = JSON.parse(key)
        if (Array.isArray(parsed) && queryKeyPrefixes.includes(parsed[0])) {
          delete cacheEntry.data[key]
          removed++
        }
      } catch {
        // skip malformed keys
      }
    })

    if (removed > 0) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheEntry))
      logger.debug(`[QueryCache] Removed ${removed} queries for prefixes: ${queryKeyPrefixes.join(', ')}`)
    }
  } catch (error) {
    logger.warn('[QueryCache] Failed to remove from persistent cache:', error)
  }
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null

/**
 * Настроить автоматическое сохранение кэша
 */
export function setupCachePersistence(queryClient: QueryClient) {
  // Восстанавливаем кэш при инициализации (синхронно, до рендера)
  restoreCache(queryClient)

  // Сохраняем кэш при изменениях (с дебаунсом)
  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (event?.type === 'updated' || event?.type === 'added') {
      // Дебаунс сохранения, чтобы не спамить localStorage
      if (saveTimeout) {
        clearTimeout(saveTimeout)
      }
      saveTimeout = setTimeout(() => {
        persistCache(queryClient)
      }, 2000) // Сохраняем через 2 секунды после последнего изменения
    }
  })

  // Сохраняем кэш перед закрытием страницы
  if (typeof window !== 'undefined') {
    const handleBeforeUnload = () => {
      persistCache(queryClient)
    }
    window.addEventListener('beforeunload', handleBeforeUnload)

    // Также сохраняем периодически (каждые 30 секунд)
    const intervalId = setInterval(() => {
      persistCache(queryClient)
    }, 30 * 1000)

    // Cleanup функция
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      clearInterval(intervalId)
      if (saveTimeout) {
        clearTimeout(saveTimeout)
      }
      unsubscribe()
    }
  }

  return unsubscribe
}

