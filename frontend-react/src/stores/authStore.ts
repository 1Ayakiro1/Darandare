import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { deleteTokenCookie, cancelAllRequests } from '@/lib/authCookies'
import { getCurrentUser, signOut } from '@/api/auth'
import type { User } from '@/types/user'
import { useGamificationStore } from '@/stores/gamificationStore'
import { useSubscriptionStore } from '@/stores/subscriptionStore'
import { logger } from '@/lib/logger'

let authStateChangeUnsubscribe: (() => void) | null = null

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
    try {
      persistUser(user)
      set({ user, isAuthenticated: !!user })
      try {
        useGamificationStore.getState().hydrateFromUser(user)
      } catch (error) {
        logger.warn('Failed to hydrate gamification store from user:', error)
      }
    } catch (error) {
      logger.warn('Failed to set user:', error)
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
      // Restore from storage first (Supabase best practice: getSession() for init, not getUser())
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        logger.debug('🔐 No session on init')
        get().setUser(null)
        try {
          deleteTokenCookie()
        } catch (e) {
          logger.warn('Failed to clear token cookie:', e)
        }
        return
      }

      logger.debug('🔐 Loading user from storage (cache)...')
      get().loadFromStorage()

      // Build full User from session (profile + gamification). Uses getSession() only — no getUser() network call.
      logger.debug('🔐 Building user from session...')
      const user = await getCurrentUser()
      if (user) {
        logger.debug('🔐 Setting user:', user.username)
        get().setUser(user)
        useSubscriptionStore.getState().fetchSubscription().catch((err) => {
          const msg = err instanceof Error ? err.message : String(err)
          if (msg.includes('Auth session not available') || msg.includes('Not authenticated')) {
            logger.debug('Fetch subscription skipped during auth init: session not ready')
          } else {
            logger.warn('Failed to fetch subscription during auth init:', err)
          }
        })
      } else {
        get().setUser(null)
        try {
          deleteTokenCookie()
        } catch (e) {
          logger.warn('Failed to clear invalid token:', e)
        }
      }

      // Single subscription for auth state (SIGNED_OUT, TOKEN_REFRESHED, etc.)
      if (!authStateChangeUnsubscribe && typeof window !== 'undefined') {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
          if (!newSession?.user) {
            get().setUser(null)
            return
          }
          if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
            getCurrentUser().then((u) => {
              if (u) get().setUser(u)
            }).catch(() => {})
          }
        })
        authStateChangeUnsubscribe = () => subscription.unsubscribe()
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

