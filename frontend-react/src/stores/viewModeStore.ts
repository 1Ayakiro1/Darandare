import { create } from 'zustand'

type ViewMode = 'default' | 'square'

interface ViewModeState {
  mode: ViewMode
  setMode: (mode: ViewMode) => void
  /** Call once after mount to sync from localStorage (avoids hydration mismatch). */
  initialize: () => void
}

const STORAGE_KEY = 'darandare:view-mode'

function loadStoredMode(): ViewMode {
  if (typeof window === 'undefined') return 'default'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'default' || stored === 'square') return stored
  const width = window.innerWidth
  // Mobile: сохраняем старое поведение — сетка по умолчанию
  if (width < 768) return 'square'
  // Desktop MD+ (≥1280px): по умолчанию показываем сетку 2x2
  if (width >= 1280) return 'square'
  // Промежуточные десктопы (768–1279): стандартные карточки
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

