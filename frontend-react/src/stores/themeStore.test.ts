import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/theme/themeStoreUtils', () => ({
  resolveTheme: (mode: string) => (mode === 'dark' ? 'dark' : 'light'),
  applyThemePreferences: () => {},
  savePreferences: () => {},
  savePreferencesImmediate: () => {},
  flushSavePreferences: () => {},
  extractPreferences: (s: { theme?: string; accent?: string; radius?: number }) => ({
    theme: s.theme ?? 'system',
    accent: s.accent ?? 'pure',
    radius: s.radius ?? 15 / 16,
  }),
  loadPreferences: () => ({}),
  clampRadius: (v: number) => Math.min(2, Math.max(0, Number.isNaN(v) ? 15 / 16 : v)),
  normalizeCustomAccent: (c: unknown) => c ?? { light: '', dark: '' },
  DEFAULT_PREFERENCES: { theme: 'system', radius: 15 / 16 },
  DEFAULT_RADIUS: 15 / 16,
  DEFAULT_CUSTOM_ACCENT_COLORS: {},
  TYPOGRAPHY_SCALES: {},
  MAX_PRESETS: 20,
}))

import { useThemeStore } from './themeStore'

describe('themeStore', () => {
  beforeEach(() => {
    useThemeStore.setState({
      theme: 'system',
      resolvedTheme: 'light',
      accent: 'pure',
      radius: 15 / 16,
    })
  })

  it('setTheme updates theme and resolvedTheme', () => {
    useThemeStore.getState().setTheme('dark')
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(useThemeStore.getState().resolvedTheme).toBe('dark')
  })

  it('setAccent updates accent', () => {
    useThemeStore.getState().setAccent('ocean')
    expect(useThemeStore.getState().accent).toBe('ocean')
  })

  it('setRadius clamps value and updates radius', () => {
    useThemeStore.getState().setRadius(0.5)
    expect(useThemeStore.getState().radius).toBe(0.5)
  })
})
