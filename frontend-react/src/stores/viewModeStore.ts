import { create } from 'zustand'

type ViewMode = 'default' | 'square' | 'compact'

interface ViewModeState {
  mode: ViewMode
  setMode: (mode: ViewMode) => void
  /** Call once after mount to sync from localStorage (avoids hydration mismatch). */
  initialize: () => void
}

const STORAGE_KEY = 'aetheris:view-mode'

function loadStoredMode(): ViewMode {
  if (typeof window === 'undefined') return 'default'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'default' || stored === 'square' || stored === 'compact') return stored
  if (window.innerWidth < 768) return 'square'
  return 'default'
}

// Initial state fixed so server and first client render match (avoids hydration mismatch).
// Sync from localStorage in a hook or after mount.
export const useViewModeStore = create<ViewModeState>((set) => ({
  mode: 'default',
  setMode: (mode) => {
    set({ mode })
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, mode)
    }
  },
  initialize: () => {
    if (typeof window === 'undefined') return
    set({ mode: loadStoredMode() })
  },
}))

