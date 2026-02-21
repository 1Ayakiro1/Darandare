/**
 * Shared QueryClient instance for the app.
 * Used by app/root.tsx (React Router v7).
 */
import { QueryClient } from '@tanstack/react-query'
import { getHttpStatus } from '@/lib/errors'
import { setupCachePersistence } from '@/lib/queryCache'
import { DEFAULT_STALE_TIME, LONG_GC_TIME } from '@/lib/queryConstants'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: (failureCount, error: unknown) => {
        const status = getHttpStatus(error)
        if (status != null && status >= 400 && status < 500) return false
        return failureCount < 3
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: DEFAULT_STALE_TIME,
      gcTime: LONG_GC_TIME,
      networkMode: 'online',
    },
    mutations: {
      retry: (failureCount, error: unknown) => {
        const status = getHttpStatus(error)
        if (status != null && status >= 400 && status < 500) return false
        return failureCount < 2
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    },
  },
})

if (typeof window !== 'undefined') {
  setupCachePersistence(queryClient)
}
