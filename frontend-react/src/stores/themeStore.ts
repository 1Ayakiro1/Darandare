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
    set({ ...preferences, resolvedTheme: resolved })

    // Listen for OS dark-mode changes (only matters when theme === 'system')
    _mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    _mediaHandler = (event: MediaQueryListEvent) => {
      if (get().theme === 'system') {
        const newResolved: ResolvedTheme = event.matches ? 'dark' : 'light'
        set({ resolvedTheme: newResolved })
      }
    }
    if (typeof _mediaQuery.addEventListener === 'function') {
      _mediaQuery.addEventListener('change', _mediaHandler)
    } else if (typeof (_mediaQuery as any).addListener === 'function') {
      ;(_mediaQuery as any).addListener(_mediaHandler)
    }
  },
  
  setTheme: (mode) => {
    const resolved = resolveTheme(mode)
    set({ theme: mode, resolvedTheme: resolved })
    setTimeout(() => savePreferencesImmediate(extractPreferences(get())), 0)
  },
  
  setAccent: (accent) => {
    set({ accent })
    savePreferences(extractPreferences(get()))
  },

  setSecondaryAccent: (accent) => {
    set({ secondaryAccent: accent })
    savePreferences(extractPreferences(get()))
  },

  setTertiaryAccent: (accent) => {
    set({ tertiaryAccent: accent })
    savePreferences(extractPreferences(get()))
  },

  setSurface: (surface) => {
    set({ surface })
    savePreferences(extractPreferences(get()))
  },

  setRadius: (radius) => {
    const nextRadius = clampRadius(radius)
    set({ radius: nextRadius })
    savePreferences(extractPreferences(get()))
  },

  setCustomAccentColor: (mode, color) => {
    const state = get()
    const normalized = normalizeHex(color, state.customAccent[mode])
    const customAccent = { ...state.customAccent, [mode]: normalized }
    set({ customAccent })
    savePreferences(extractPreferences(get()))
  },

  setTypography: (value) => {
    set({ typography: value })
    savePreferences(extractPreferences(get()))
  },

  setContrast: (value) => {
    set({ contrast: value })
    savePreferences(extractPreferences(get()))
  },

  setDensity: (value) => {
    const nextDensity = Math.min(1.15, Math.max(0.85, value))
    set({ density: nextDensity })
    savePreferences(extractPreferences(get()))
  },

  setDepth: (value) => {
    set({ depth: value })
    savePreferences(extractPreferences(get()))
  },

  setMotion: (value) => {
    set({ motion: value })
    savePreferences(extractPreferences(get()))
  },

  applyTheme: (params) => {
    const state = get()
    if (!SURFACE_PRESETS[params.surface]) return
    const next = {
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
    set(next)
    setTimeout(() => savePreferencesImmediate(extractPreferences(get())), 0)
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
