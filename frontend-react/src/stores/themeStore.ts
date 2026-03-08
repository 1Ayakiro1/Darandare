/**
 * Theme Store - управление настройками внешнего вида приложения.
 * Использует Zustand для state management.
 */
import { create } from 'zustand'
import type {
  AccentColor as _AccentColor,
  AppearancePreset,
  ResolvedTheme,
  ThemeState,
} from '@/types/theme'
import { normalizeHex } from '@/theme/colorUtils'
import { SURFACE_PRESETS } from '@/theme/surfacePresets'
import {
  DEFAULT_PREFERENCES,
  DEFAULT_RADIUS as _DEFAULT_RADIUS,
  DEFAULT_CUSTOM_ACCENT_COLORS as _DEFAULT_CUSTOM_ACCENT_COLORS,
  TYPOGRAPHY_SCALES as _TYPOGRAPHY_SCALES,
  MAX_PRESETS,
  resolveTheme,
  clampRadius,
  normalizeCustomAccent,
  loadPreferences,
  savePreferences,
  savePreferencesImmediate,
  flushSavePreferences,
  extractPreferences,
  applyThemePreferences,
} from '@/theme/themeStoreUtils'

// Re-export lightweight helpers only. Heavy preset data (ACCENT_COLOR_PRESETS, SURFACE_PRESETS)
// should be imported directly from '@/theme/accentPresets' and '@/theme/surfacePresets'
// by UI components that need them. This avoids pulling ~8KB of preset data through themeStore
// into every consumer and gives Vite better code-splitting opportunities.
export { buildCustomAccentOption } from '@/theme/accentPresets'
export { DEFAULT_RADIUS, DEFAULT_CUSTOM_ACCENT_COLORS, TYPOGRAPHY_SCALES, DEFAULT_PREFERENCES, MAX_PRESETS, getThemeCSSVars, getResolvedThemeFromDOM } from '@/theme/themeStoreUtils'

// Re-export types for consumers that import from themeStore
export type { ThemeMode, ThemeState, ResolvedTheme, TypographyScale, ContrastMode, DepthStyle, MotionPreference, SurfaceStyle, AccentColor, CustomAccentColors, AppearancePreset } from '@/types/theme'

let isInitialized = false
// Keep references to clean up the system-theme listener on re-init / HMR
let _mediaQuery: MediaQueryList | null = null
let _mediaHandler: ((e: MediaQueryListEvent) => void) | null = null

function cleanupMediaListener() {
  if (_mediaQuery && _mediaHandler) {
    if (typeof _mediaQuery.removeEventListener === 'function') {
      _mediaQuery.removeEventListener('change', _mediaHandler)
    } else if (typeof (_mediaQuery as any).removeListener === 'function') {
      ;(_mediaQuery as any).removeListener(_mediaHandler)
    }
  }
  _mediaQuery = null
  _mediaHandler = null
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  ...DEFAULT_PREFERENCES,
  resolvedTheme: 'light' as ResolvedTheme,
  
  initialize: () => {
    if (isInitialized || typeof window === 'undefined') return
    isInitialized = true

    // Clean up any previous listener (HMR safety)
    cleanupMediaListener()

    // Keep DOM in sync: apply theme on every store change (theme, accent, surface, etc.)
    useThemeStore.subscribe((state) => {
      applyThemePreferences(state)
    })

    const preferences = loadPreferences()
    const resolved = resolveTheme(preferences.theme)
    set((state) => {
      const nextState = { ...state, ...preferences, resolvedTheme: resolved }
      applyThemePreferences(nextState)
      return { ...preferences, resolvedTheme: resolved }
    })

    // Listen for OS dark-mode changes (only matters when theme === 'system')
    _mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    _mediaHandler = (event: MediaQueryListEvent) => {
      if (get().theme === 'system') {
        const newResolved: ResolvedTheme = event.matches ? 'dark' : 'light'
        set((state) => {
          const nextState = { ...state, resolvedTheme: newResolved }
          applyThemePreferences(nextState)
          return { resolvedTheme: newResolved }
        })
      }
    }
    if (typeof _mediaQuery.addEventListener === 'function') {
      _mediaQuery.addEventListener('change', _mediaHandler)
    } else if (typeof (_mediaQuery as any).addListener === 'function') {
      ;(_mediaQuery as any).addListener(_mediaHandler)
    }
  },
  
  setTheme: (mode) => {
    set((state) => {
      const resolved = resolveTheme(mode)
      const nextState = { ...state, theme: mode, resolvedTheme: resolved }
      applyThemePreferences(nextState)
      // Theme mode is a critical, one-shot change — save immediately
      savePreferencesImmediate(extractPreferences(nextState))
      return { theme: mode, resolvedTheme: resolved }
    })
  },
  
  setAccent: (accent) => {
    set((state) => {
      const nextState = { ...state, accent }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { accent }
    })
  },
  
  setSecondaryAccent: (accent) => {
    set((state) => {
      const nextState = { ...state, secondaryAccent: accent }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { secondaryAccent: accent }
    })
  },
  
  setTertiaryAccent: (accent) => {
    set((state) => {
      const nextState = { ...state, tertiaryAccent: accent }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { tertiaryAccent: accent }
    })
  },
  
  setSurface: (surface) => {
    set((state) => {
      const nextState = { ...state, surface }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { surface }
    })
  },
  
  setRadius: (radius) => {
    const nextRadius = clampRadius(radius)
    set((state) => {
      const nextState = { ...state, radius: nextRadius }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { radius: nextRadius }
    })
  },
  
  setCustomAccentColor: (mode, color) => {
    set((state) => {
      const normalized = normalizeHex(color, state.customAccent[mode])
      const customAccent = { ...state.customAccent, [mode]: normalized }
      const nextState = { ...state, customAccent }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { customAccent }
    })
  },
  
  setTypography: (value) => {
    set((state) => {
      const nextState = { ...state, typography: value }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { typography: value }
    })
  },
  
  setContrast: (value) => {
    set((state) => {
      const nextState = { ...state, contrast: value }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { contrast: value }
    })
  },
  
  setDensity: (value) => {
    const nextDensity = Math.min(1.15, Math.max(0.85, value))
    set((state) => {
      const nextState = { ...state, density: nextDensity }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { density: nextDensity }
    })
  },
  
  setDepth: (value) => {
    set((state) => {
      const nextState = { ...state, depth: value }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { depth: value }
    })
  },
  
  setMotion: (value) => {
    set((state) => {
      const nextState = { ...state, motion: value }
      applyThemePreferences(nextState)
      savePreferences(extractPreferences(nextState))
      return { motion: value }
    })
  },
  
  applyTheme: (params) => {
    set((state) => {
      const nextState = {
        ...state,
        accent: params.accent,
        secondaryAccent: params.secondaryAccent,
        tertiaryAccent: params.tertiaryAccent,
        surface: params.surface,
        radius: clampRadius(params.radius),
        typography: params.typography,
        contrast: params.contrast,
        depth: params.depth,
        motion: params.motion,
        activeThemeId: params.id,
      }
      if (!SURFACE_PRESETS[nextState.surface]) {
        return state
      }
      applyThemePreferences(nextState)
      // Applying a full theme preset is a critical action — save immediately
      savePreferencesImmediate(extractPreferences(nextState))
      return {
        accent: params.accent,
        secondaryAccent: params.secondaryAccent,
        tertiaryAccent: params.tertiaryAccent,
        surface: params.surface,
        radius: clampRadius(params.radius),
        typography: params.typography,
        contrast: params.contrast,
        depth: params.depth,
        motion: params.motion,
        activeThemeId: params.id,
      }
    })
  },
  
  savePreset: (name) => {
    const trimmed = name.trim()
    if (!trimmed) return null
    // Enforce preset limit to prevent localStorage bloat
    if (useThemeStore.getState().presets.length >= MAX_PRESETS) return null
    // Flush any pending debounced save so preset captures latest state
    flushSavePreferences()
    let createdPreset: AppearancePreset | null = null
    set((state) => {
      const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `preset-${Date.now()}-${Math.floor(Math.random() * 1e4)}`
      const preset: AppearancePreset = {
        id,
        name: trimmed,
        createdAt: Date.now(),
        settings: {
          theme: state.theme,
          accent: state.accent,
          surface: state.surface,
          customAccent: state.customAccent,
          radius: state.radius,
          typography: state.typography,
          contrast: state.contrast,
          density: state.density,
          depth: state.depth,
          motion: state.motion,
        },
      }
      createdPreset = preset
      const presets = [...state.presets, preset]
      const nextState = { ...state, presets }
      savePreferencesImmediate(extractPreferences(nextState))
      return { presets }
    })
    return createdPreset
  },
  
  deletePreset: (id) => {
    set((state) => {
      const presets = state.presets.filter((p) => p.id !== id)
      const nextState = { ...state, presets }
      savePreferencesImmediate(extractPreferences(nextState))
      return { presets }
    })
  },
  
  applyPreset: (id) => {
    set((state) => {
      const preset = state.presets.find((p) => p.id === id)
      if (!preset) return {}
      const resolved = resolveTheme(preset.settings.theme)
      const nextState = {
        ...state,
        ...preset.settings,
        surface: preset.settings.surface,
        customAccent: normalizeCustomAccent(preset.settings.customAccent),
        resolvedTheme: resolved,
      }
      applyThemePreferences(nextState)
      savePreferencesImmediate(extractPreferences(nextState))
      return {
        ...preset.settings,
        resolvedTheme: resolved,
        customAccent: nextState.customAccent,
        surface: nextState.surface,
      }
    })
  },
}))
