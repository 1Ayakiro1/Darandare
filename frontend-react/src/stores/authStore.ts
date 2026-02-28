import { create } from 'zustand'
import { getTokenFromCookie, deleteTokenCookie, cancelAllRequests } from '@/lib/authCookies'
import { getCurrentUser, signOut } from '@/api/auth'
import type { User } from '@/types/user'
import { useGamificationStore } from '@/stores/gamificationStore'
import { useSubscriptionStore } from '@/stores/subscriptionStore'
import { logger } from '@/lib/logger'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  initializing: boolean
  setUser: (user: User | null) => void
  loadFromStorage: () => void
  initialize: () => Promise<void>
  logout: () => Promise<void>
}

function persistUser(user: User | null) {
  try {
    if (user) {
      localStorage.setItem('auth.user', JSON.stringify(user))
    } else {
      localStorage.removeItem('auth.user')
    }
  } catch (error) {
    logger.warn('Failed to persist auth user:', error)
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  initializing: false,
  setUser: (user) => {
    persistUser(user)
    set({ user, isAuthenticated: !!user })
    try {
      useGamificationStore.getState().hydrateFromUser(user)
    } catch (error) {
      logger.warn('Failed to hydrate gamification store from user:', error)
    }
  },
  loadFromStorage: () => {
    if (typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem('auth.user')
      if (raw) {
        const parsed = JSON.parse(raw) as User
        set({ user: parsed, isAuthenticated: true })
        try {
          useGamificationStore.getState().hydrateFromUser(parsed)
        } catch (error) {
          logger.warn('Failed to hydrate gamification store from storage:', error)
        }
      }
    } catch (error) {
      logger.warn('Failed to load auth user from storage:', error)
      set({ user: null, isAuthenticated: false })
    }
  },
  initialize: async () => {
    if (get().initializing) return

    logger.debug('🔐 AuthStore initialize called')
    set({ initializing: true })

    try {
      logger.debug('🔐 Loading user from storage...')
      get().loadFromStorage()

      const token = getTokenFromCookie()
      logger.debug('🔐 Token from cookie:', !!token)

      // Try getCurrentUser even without cookie: Supabase OAuth stores session in localStorage,
      // so we can restore user from supabase.auth.getUser() when cookie is missing.
      logger.debug('🔐 Fetching current user...')
      const user = await getCurrentUser()
      if (user) {
        logger.debug('🔐 Setting user:', user.nickname)
        get().setUser(user)
        // Fetch subscription data in background (non-blocking)
        useSubscriptionStore.getState().fetchSubscription().catch((err) => {
          const msg = err instanceof Error ? err.message : String(err)
          if (msg.includes('Auth session not available') || msg.includes('Not authenticated')) {
            logger.debug('Fetch subscription skipped during auth init: session not ready')
          } else {
            logger.warn('Failed to fetch subscription during auth init:', err)
          }
        })
      } else {
        logger.warn('🔐 No user returned from getCurrentUser - session invalid')
        // Сессия невалидна - очищаем состояние
        get().setUser(null)
        // Очищаем токен из cookie, если он есть
        try {
          deleteTokenCookie()
        } catch (error) {
          logger.warn('Failed to clear invalid token:', error)
        }
      }
    } catch (error) {
      logger.warn('Failed to initialize auth state:', error)
      get().setUser(null)
    } finally {
      logger.debug('🔐 AuthStore initialize completed')
      set({ initializing: false })
    }
  },
  logout: async () => {
    try {
      cancelAllRequests()
    } catch (error) {
      logger.warn('Failed to cancel pending requests:', error)
    }

    // Используем Supabase signOut вместо старого API
    try {
      await signOut()
    } catch (error) {
      logger.warn('Supabase logout failed, continuing with local cleanup:', error)
    }

    try {
      if (typeof document !== 'undefined') {
        deleteTokenCookie()
        document.cookie = 'refreshToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax'
      }
    } catch (error) {
      logger.warn('Failed to clear auth cookies:', error)
    }

    persistUser(null)
    set({ user: null, isAuthenticated: false })
    useGamificationStore.getState().hydrateFromUser(null)
    useSubscriptionStore.getState().clear()
  },
}))

if (typeof window !== 'undefined') {
  window.addEventListener('auth:unauthorized', () => {
    const { isAuthenticated } = useAuthStore.getState()
    if (isAuthenticated) {
      void useAuthStore.getState().logout()
    }
  })
}

