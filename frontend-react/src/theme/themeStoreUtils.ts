/**
 * Вспомогательные функции для themeStore.
 * Вынесены для улучшения читаемости и тестируемости.
 */
import { logger } from '@/lib/logger'
import type {
  AccentColor,
  AppearancePreset,
  AppearancePresetSettings,
  ContrastMode,
  CustomAccentColors,
  DepthStyle,
  MotionPreference,
  ResolvedTheme,
  StoredPreferences,
  SurfaceStyle,
  ThemeMode,
  ThemeState,
  TypographyScale,
} from '@/types/theme'
import { DEFAULT_CUSTOM_ACCENT } from '@/theme/constants'
import { hslToOklchString, hslStringToHex, normalizeHex } from '@/theme/colorUtils'
import { ACCENT_COLORS, generateDestructiveColor, getCustomAccentTones } from '@/theme/accentPresets'
import { SURFACE_PRESETS, SURFACE_STYLE_VALUES } from '@/theme/surfacePresets'

const STORAGE_KEY = 'aetheris:appearance'

// Единая «тема по умолчанию»: первый заход, кнопка «Сбросить по умолчанию» и карточка в галерее тем.
export const DEFAULT_PREFERENCES: StoredPreferences = {
  theme: 'system',
  accent: 'pure',
  surface: 'default',
  radius: 15 / 16, // 15px
  customAccent: DEFAULT_CUSTOM_ACCENT,
  typography: 'comfortable',
  contrast: 'standard',
  density: 1,
  depth: 'soft',
  motion: 'default',
  presets: [],
}

export const DEFAULT_RADIUS = DEFAULT_PREFERENCES.radius
export const DEFAULT_CUSTOM_ACCENT_COLORS = DEFAULT_CUSTOM_ACCENT

export const TYPOGRAPHY_SCALES: Record<TypographyScale, { label: string; description: string; scale: number }> = {
  default: { label: 'Default', description: 'Balanced reading size', scale: 1 },
  comfortable: { label: 'Comfortable', description: 'Slightly larger type for relaxing reading', scale: 1.06 },
  compact: { label: 'Compact', description: 'A tighter, more data-dense layout', scale: 0.94 },
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'system' && typeof window !== 'undefined') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    return prefersDark ? 'dark' : 'light'
  }
  return mode === 'dark' ? 'dark' : 'light'
}

export function clampRadius(value: number) {
  const min = 0
  const max = 2
  if (Number.isNaN(value)) return DEFAULT_PREFERENCES.radius
  return Math.min(max, Math.max(min, value))
}

export function normalizeCustomAccent(customAccent: CustomAccentColors | undefined): CustomAccentColors {
  return {
    light: normalizeHex(customAccent?.light, DEFAULT_CUSTOM_ACCENT.light),
    dark: normalizeHex(customAccent?.dark, DEFAULT_CUSTOM_ACCENT.dark),
  }
}

export function validateAccent(accent: unknown): accent is AccentColor {
  return typeof accent === 'string' && (accent === 'custom' || accent in ACCENT_COLORS)
}

export function loadPreferences(): StoredPreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PREFERENCES }
  }

  const storedRaw = window.localStorage.getItem(STORAGE_KEY)
  if (storedRaw) {
    try {
      const parsed = JSON.parse(storedRaw) as Partial<StoredPreferences>
      const accent = parsed.accent
      const isAccentValid = validateAccent(accent)
      const secondaryAccent = validateAccent(parsed.secondaryAccent) ? parsed.secondaryAccent : undefined
      const tertiaryAccent = validateAccent(parsed.tertiaryAccent) ? parsed.tertiaryAccent : undefined
      
      return {
        theme: parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : DEFAULT_PREFERENCES.theme,
        accent: isAccentValid ? (accent as AccentColor) : DEFAULT_PREFERENCES.accent,
        secondaryAccent,
        tertiaryAccent,
        surface:
          typeof parsed.surface === 'string' && SURFACE_STYLE_VALUES.includes(parsed.surface as SurfaceStyle)
            ? (parsed.surface as SurfaceStyle)
            : DEFAULT_PREFERENCES.surface,
        radius: clampRadius(parsed.radius ?? DEFAULT_PREFERENCES.radius),
        customAccent: normalizeCustomAccent(parsed.customAccent),
        typography: (parsed.typography as TypographyScale) ?? DEFAULT_PREFERENCES.typography,
        contrast: (parsed.contrast as ContrastMode) ?? DEFAULT_PREFERENCES.contrast,
        density: typeof parsed.density === 'number' ? parsed.density : DEFAULT_PREFERENCES.density,
        depth: (parsed.depth as DepthStyle) ?? DEFAULT_PREFERENCES.depth,
        motion: (parsed.motion as MotionPreference) ?? DEFAULT_PREFERENCES.motion,
        presets: Array.isArray(parsed.presets)
          ? (parsed.presets as AppearancePreset[]).map((preset) => {
              const settings = preset.settings ?? ({} as Partial<AppearancePresetSettings>)
              const presetAccent = settings.accent
              const presetAccentValid = validateAccent(presetAccent)
              return {
                ...preset,
                settings: {
                  theme:
                    settings.theme === 'light' || settings.theme === 'dark' || settings.theme === 'system'
                      ? settings.theme
                      : DEFAULT_PREFERENCES.theme,
                  accent: presetAccentValid ? (presetAccent as AccentColor) : DEFAULT_PREFERENCES.accent,
                  surface:
                    typeof settings.surface === 'string' && SURFACE_STYLE_VALUES.includes(settings.surface as SurfaceStyle)
                      ? (settings.surface as SurfaceStyle)
                      : DEFAULT_PREFERENCES.surface,
                  customAccent: normalizeCustomAccent(settings.customAccent),
                  radius: clampRadius(settings.radius ?? DEFAULT_PREFERENCES.radius),
                  typography: (settings.typography as TypographyScale) ?? DEFAULT_PREFERENCES.typography,
                  contrast: (settings.contrast as ContrastMode) ?? DEFAULT_PREFERENCES.contrast,
                  density: typeof settings.density === 'number' ? settings.density : DEFAULT_PREFERENCES.density,
                  depth: (settings.depth as DepthStyle) ?? DEFAULT_PREFERENCES.depth,
                  motion: (settings.motion as MotionPreference) ?? DEFAULT_PREFERENCES.motion,
                },
              }
            })
          : DEFAULT_PREFERENCES.presets,
        activeThemeId: typeof parsed.activeThemeId === 'string' ? parsed.activeThemeId : undefined,
      }
    } catch {
      // ignore corrupted storage
    }
  }

  // Migrate legacy 'theme' key — read once, then remove
  const legacyTheme = window.localStorage.getItem('theme')
  if (legacyTheme === 'dark' || legacyTheme === 'light') {
    window.localStorage.removeItem('theme')
    const migrated = { ...DEFAULT_PREFERENCES, theme: legacyTheme as ThemeMode }
    // Persist migrated preferences so the legacy key is never read again
    savePreferencesImmediate(migrated)
    return migrated
  }

  return { ...DEFAULT_PREFERENCES }
}

/**
 * Immediately saves preferences to localStorage.
 * Used internally by the debounced wrapper and for critical saves (presets, theme mode).
 */
export function savePreferencesImmediate(preferences: StoredPreferences) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))

  // Cache preloader colors for FOUC script on next page load.
  // Written only here (not on every applyThemePreferencesSync) to avoid excessive
  // localStorage writes during slider drags and other frequent updates.
  const resolved = resolveTheme(preferences.theme)
  const surfacePreset = SURFACE_PRESETS[preferences.surface]
  if (surfacePreset?.values?.[resolved]) {
    const vals = surfacePreset.values[resolved]
    window.localStorage.setItem('aetheris:preloader-bg', vals.background)
    window.localStorage.setItem('aetheris:preloader-color', vals.foreground)
  }
}

let _saveTimer: ReturnType<typeof setTimeout> | null = null

/**
 * Debounced save — waits 250ms before writing to localStorage.
 * Prevents excessive writes when dragging sliders (radius, density).
 * Call savePreferencesImmediate() for critical, one-shot saves (preset, theme mode).
 */
export function savePreferences(preferences: StoredPreferences) {
  if (typeof window === 'undefined') return
  if (_saveTimer) clearTimeout(_saveTimer)
  _saveTimer = setTimeout(() => {
    _saveTimer = null
    savePreferencesImmediate(preferences)
  }, 250)
}

/**
 * Flush any pending debounced save immediately.
 * Useful before page unload or when saving presets.
 */
export function flushSavePreferences() {
  if (_saveTimer) {
    clearTimeout(_saveTimer)
    _saveTimer = null
  }
}

export function extractPreferences(state: ThemeState): StoredPreferences {
  return {
    theme: state.theme,
    accent: state.accent,
    secondaryAccent: state.secondaryAccent,
    tertiaryAccent: state.tertiaryAccent,
    surface: state.surface,
    radius: state.radius,
    customAccent: state.customAccent,
    typography: state.typography,
    contrast: state.contrast,
    density: state.density,
    depth: state.depth,
    motion: state.motion,
    presets: state.presets,
    activeThemeId: state.activeThemeId,
  }
}

/** Делает поверхности светлыми и живыми — добавляет насыщенность и оптимальную яркость. */
function muteSurfaceForContrast(hsl: string, isLight: boolean): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return hsl
  const h = parts[0]
  const sMatch = parts[1].match(/^([\d.]+)%?$/)
  let s = sMatch ? parseFloat(sMatch[1]) : 0
  const lMatch = parts[2].match(/^([\d.]+)%?$/)
  if (!lMatch) return hsl
  let l = parseFloat(lMatch[1])
  if (Number.isNaN(l)) return hsl
  // Добавляем чуть больше насыщенности для живости
  s = Math.min(100, s * 1.15)
  if (isLight) {
    l = Math.min(100, l + 1.5) // чуть светлее и ярче
  } else {
    l = Math.min(100, l + 7) // в тёмной теме — заметно светлее
  }
  return `${h} ${s.toFixed(1)}% ${l.toFixed(1)}%`
}

/** Осветляет и оживляет muted-поверхности с лёгкой насыщенностью. */
function lightenMuted(hsl: string, isLight: boolean): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return hsl
  const h = parts[0]
  const sMatch = parts[1].match(/^([\d.]+)%?$/)
  let s = sMatch ? parseFloat(sMatch[1]) : 0
  const lMatch = parts[2].match(/^([\d.]+)%?$/)
  if (!lMatch) return hsl
  let l = parseFloat(lMatch[1])
  if (Number.isNaN(l)) return hsl
  // Чуть больше цвета для жизни
  s = Math.min(100, s * 1.12)
  if (isLight) {
    l = Math.min(100, l + 4)
  } else {
    l = Math.min(100, l + 6)
  }
  return `${h} ${s.toFixed(1)}% ${l.toFixed(1)}%`
}

/**
 * Смешивает два цвета в HSL (H, S%, L%). t=0 → a, t=1 → b.
 * H берётся от b (muted), чтобы оттенок поверхностей был согласован с muted.
 */
function mixHSL(hslA: string, hslB: string, t: number): string {
  const parse = (hsl: string) => {
    const parts = hsl.trim().split(/\s+/)
    if (parts.length !== 3) return null
    const h = parseFloat(parts[0])
    const s = parseFloat(parts[1].replace('%', ''))
    const l = parseFloat(parts[2].replace('%', ''))
    if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return null
    return { h, s, l }
  }
  const a = parse(hslA)
  const b = parse(hslB)
  if (!a || !b) return hslA
  const s = a.s * (1 - t) + b.s * t
  const l = a.l * (1 - t) + b.l * t
  return `${b.h} ${Math.max(0, Math.min(100, s)).toFixed(1)}% ${Math.max(0, Math.min(100, l)).toFixed(1)}%`
}

/** Границы мягкие, но видимые — сбалансированная насыщенность. */
function dimBorder(hsl: string, isLight: boolean): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return hsl
  const h = parts[0]
  const sMatch = parts[1].match(/^([\d.]+)%?$/)
  let s = sMatch ? parseFloat(sMatch[1]) : 0
  const lMatch = parts[2].match(/^([\d.]+)%?$/)
  if (!lMatch) return hsl
  let l = parseFloat(lMatch[1])
  if (Number.isNaN(l)) return hsl
  // Меньше обесцвечиваем — оставляем чуть больше цвета
  s = Math.max(0, s * 0.75)
  if (isLight) {
    l = Math.min(100, l + 4) // чуть менее яркие, но видимые
  } else {
    l = Math.max(0, l - 3)
  }
  return `${h} ${s.toFixed(1)}% ${l.toFixed(1)}%`
}

/** Вторичные поверхности с хорошей глубиной и насыщенностью. */
function lightenSurface(hsl: string, isLight: boolean): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return hsl
  const h = parts[0]
  const sMatch = parts[1].match(/^([\d.]+)%?$/)
  let s = sMatch ? parseFloat(sMatch[1]) : 0
  const lMatch = parts[2].match(/^([\d.]+)%?$/)
  if (!lMatch) return hsl
  let l = parseFloat(lMatch[1])
  if (Number.isNaN(l)) return hsl
  s = Math.min(100, s * 1.1)
  if (isLight) {
    l = Math.min(100, l + 2.5)
  } else {
    l = Math.min(100, l + 5)
  }
  return `${h} ${s.toFixed(1)}% ${l.toFixed(1)}%`
}

/** Добавляет глубину и контраст foreground-тексту для читаемости. */
function enhanceForeground(hsl: string, isLight: boolean): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return hsl
  const h = parts[0]
  const sMatch = parts[1].match(/^([\d.]+)%?$/)
  let s = sMatch ? parseFloat(sMatch[1]) : 0
  const lMatch = parts[2].match(/^([\d.]+)%?$/)
  if (!lMatch) return hsl
  let l = parseFloat(lMatch[1])
  if (Number.isNaN(l)) return hsl
  // Чуть больше насыщенности текста
  s = Math.min(100, s * 1.08)
  if (isLight) {
    l = Math.max(0, l - 2) // темнее для контраста
  } else {
    l = Math.min(100, l + 2) // ярче для читаемости
  }
  return `${h} ${s.toFixed(1)}% ${l.toFixed(1)}%`
}

function applyBoldContrast(
  colors: {
    background: string
    foreground: string
    card: string
    cardForeground: string
    popover: string
    popoverForeground: string
    muted: string
    mutedForeground: string
    secondary: string
    secondaryForeground: string
    border: string
    input: string
  },
  resolved: ResolvedTheme
): typeof colors {
  const adjustHSL = (hsl: string, isBackground: boolean, isLight: boolean): string => {
    const parts = hsl.trim().split(/\s+/)
    if (parts.length !== 3) return hsl
    const h = parseFloat(parts[0])
    const s = parseFloat(parts[1].replace('%', ''))
    const l = parseFloat(parts[2].replace('%', ''))
    if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return hsl
    const newS = Math.min(100, s * 1.18)
    let newL = l
    if (isLight) {
      if (isBackground) {
        newL = Math.min(100, l * 1.06)
      } else {
        newL = l > 50 ? Math.max(0, l * 0.92) : Math.max(0, l * 0.88)
      }
    } else {
      if (isBackground) {
        newL = Math.max(0, l * 0.90)
      } else {
        newL = Math.min(100, l * 1.08)
      }
    }
    return `${h} ${newS.toFixed(1)}% ${newL.toFixed(1)}%`
  }
  const isLight = resolved === 'light'
  return {
    background: adjustHSL(colors.background, true, isLight),
    foreground: adjustHSL(colors.foreground, false, isLight),
    card: adjustHSL(colors.card, true, isLight),
    cardForeground: adjustHSL(colors.cardForeground, false, isLight),
    popover: adjustHSL(colors.popover, true, isLight),
    popoverForeground: adjustHSL(colors.popoverForeground, false, isLight),
    muted: adjustHSL(colors.muted, true, isLight),
    mutedForeground: adjustHSL(colors.mutedForeground, false, isLight),
    secondary: adjustHSL(colors.secondary, true, isLight),
    secondaryForeground: adjustHSL(colors.secondaryForeground, false, isLight),
    border: adjustHSL(colors.border, true, isLight),
    input: adjustHSL(colors.input, true, isLight),
  }
}

// ─── Theme transition helpers ─────────────────────────────────────────────────
let _transitionTimer: ReturnType<typeof setTimeout> | null = null
const THEME_TRANSITION_MS = 300

/**
 * Add a temporary attribute that enables smooth CSS transitions while the theme
 * switches, then remove it so normal interactions (hover, focus) aren't slowed.
 */
function enableThemeTransition() {
  const root = document.documentElement
  if (_transitionTimer) clearTimeout(_transitionTimer)
  root.setAttribute('data-theme-transitioning', '')
  _transitionTimer = setTimeout(() => {
    root.removeAttribute('data-theme-transitioning')
    _transitionTimer = null
  }, THEME_TRANSITION_MS)
}

// ─── Accent-layer helper (DRY for primary / secondary / tertiary) ─────────────
function resolveAccentValues(
  accentKey: AccentColor | undefined,
  customAccent: ThemeState['customAccent'],
  resolved: ResolvedTheme
) {
  if (!accentKey) return null
  return accentKey === 'custom'
    ? getCustomAccentTones(customAccent)[resolved]
    : ACCENT_COLORS[accentKey as Exclude<AccentColor, 'custom'>].values[resolved]
}

// ─── Public entry point ───────────────────────────────────────────────────────
export function applyThemePreferences(state: ThemeState) {
  if (typeof document === 'undefined') return
  // Use requestAnimationFrame to coalesce with any pending layout work
  requestAnimationFrame(() => {
    applyThemePreferencesSync(state)
  })
}

function applyThemePreferencesSync(state: ThemeState) {
  const root = document.documentElement
  let actualResolved: ResolvedTheme = state.resolvedTheme
  if (!actualResolved || (actualResolved !== 'light' && actualResolved !== 'dark')) {
    logger.error('❌ Invalid resolvedTheme:', actualResolved, 'Falling back to light')
    actualResolved = 'light'
  }

  // ── Enable smooth transition ──────────────────────────────────────────────
  enableThemeTransition()

  // ── Data attributes & dark class ──────────────────────────────────────────
  root.classList.toggle('dark', actualResolved === 'dark')
  root.dataset.theme = state.theme
  root.dataset.surface = state.surface
  root.dataset.contrast = state.contrast
  root.dataset.depth = state.depth
  root.dataset.motion = state.motion
  root.dataset.typography = state.typography

  logger.debug('🎨 Setting dataset attributes:', {
    theme: state.theme, surface: state.surface, contrast: state.contrast,
    depth: state.depth, motion: state.motion, typography: state.typography,
    resolved: actualResolved, hasDarkClass: root.classList.contains('dark'),
  })

  // ── Resolve accent values ─────────────────────────────────────────────────
  const accentValues = resolveAccentValues(state.accent, state.customAccent, actualResolved)!
  const secondaryAccentValues = resolveAccentValues(state.secondaryAccent, state.customAccent, actualResolved)
  const tertiaryAccentValues = resolveAccentValues(state.tertiaryAccent, state.customAccent, actualResolved)

  // ── Resolve surface values ────────────────────────────────────────────────
  const surfacePreset = SURFACE_PRESETS[state.surface]
  if (!surfacePreset) {
    logger.error('❌ Surface "' + state.surface + '" not found in SURFACE_PRESETS')
    return
  }
  if (!surfacePreset.values?.[actualResolved]) {
    const fallbackMode = surfacePreset.values?.light ? 'light' : 'dark'
    logger.warn('⚠️ Falling back to "' + fallbackMode + '" for surface "' + state.surface + '"')
    actualResolved = fallbackMode as ResolvedTheme
  }

  let surfaceValues = surfacePreset.values[actualResolved]
  if (state.contrast === 'bold') {
    surfaceValues = applyBoldContrast(surfaceValues, actualResolved)
  }

  const isLight = actualResolved === 'light'
  const fgEnhanced = enhanceForeground(surfaceValues.foreground, isLight)
  const surfaceSubtleHsl = mixHSL(surfaceValues.background, surfaceValues.muted, isLight ? 0.12 : 0.18)
  const surfaceHoverHsl = mixHSL(surfaceValues.background, surfaceValues.muted, isLight ? 0.22 : 0.28)
  const destructiveColors = generateDestructiveColor(accentValues, actualResolved)
  const typographyScale = TYPOGRAPHY_SCALES[state.typography]?.scale ?? 1

  // ── Build all CSS variables in a single Map, then apply in one pass ───────
  const vars = new Map<string, string>()

  // Accent (primary)
  vars.set('--primary', accentValues.primary)
  vars.set('--primary-foreground', accentValues.primaryForeground)
  vars.set('--ring', accentValues.ring)
  vars.set('--accent', accentValues.accent)
  vars.set('--accent-foreground', accentValues.accentForeground)

  // Secondary accent
  if (secondaryAccentValues) {
    vars.set('--primary-secondary', secondaryAccentValues.primary)
    vars.set('--primary-secondary-foreground', secondaryAccentValues.primaryForeground)
    vars.set('--accent-secondary', secondaryAccentValues.accent)
    vars.set('--accent-secondary-foreground', secondaryAccentValues.accentForeground)
    vars.set('--ring-secondary', secondaryAccentValues.ring)
  }

  // Tertiary accent
  if (tertiaryAccentValues) {
    vars.set('--primary-tertiary', tertiaryAccentValues.primary)
    vars.set('--primary-tertiary-foreground', tertiaryAccentValues.primaryForeground)
    vars.set('--accent-tertiary', tertiaryAccentValues.accent)
    vars.set('--accent-tertiary-foreground', tertiaryAccentValues.accentForeground)
    vars.set('--ring-tertiary', tertiaryAccentValues.ring)
  }

  // Radius
  vars.set('--radius', `${state.radius}rem`)
  vars.set('--radius-xs', `min(${state.radius}rem, 0.375rem)`)
  vars.set('--radius-sm', `min(${state.radius}rem, 0.5rem)`)
  vars.set('--radius-md', `min(${state.radius}rem, 0.75rem)`)
  vars.set('--radius-lg', `${state.radius}rem`)

  // Typography & density
  vars.set('--aetheris-font-scale', typographyScale.toString())
  vars.set('--aetheris-density', state.density.toString())

  // Surface colors
  vars.set('--background', surfaceValues.background)
  vars.set('--foreground', fgEnhanced)
  vars.set('--card', muteSurfaceForContrast(surfaceValues.card, isLight))
  vars.set('--card-foreground', enhanceForeground(surfaceValues.cardForeground, isLight))
  vars.set('--popover', muteSurfaceForContrast(surfaceValues.popover, isLight))
  vars.set('--popover-foreground', enhanceForeground(surfaceValues.popoverForeground, isLight))
  vars.set('--muted', lightenMuted(surfaceValues.muted, isLight))
  vars.set('--muted-foreground', surfaceValues.mutedForeground)
  vars.set('--surface-subtle', hslToOklchString(surfaceSubtleHsl))
  vars.set('--surface-hover', hslToOklchString(surfaceHoverHsl))
  vars.set('--secondary', lightenSurface(surfaceValues.secondary, isLight))
  vars.set('--secondary-foreground', surfaceValues.secondaryForeground)
  vars.set('--border', dimBorder(surfaceValues.border, isLight))
  vars.set('--input', lightenSurface(surfaceValues.input, isLight))

  // Sidebar
  vars.set('--sidebar-background', lightenMuted(surfaceValues.muted, isLight))
  vars.set('--sidebar-foreground', enhanceForeground(surfaceValues.foreground, isLight))
  vars.set('--sidebar-primary', accentValues.primary)
  vars.set('--sidebar-primary-foreground', accentValues.primaryForeground)
  vars.set('--sidebar-accent', lightenSurface(surfaceValues.secondary, isLight))
  vars.set('--sidebar-accent-foreground', surfaceValues.secondaryForeground)
  vars.set('--sidebar-border', dimBorder(surfaceValues.border, isLight))
  vars.set('--sidebar-ring', accentValues.ring)

  // Destructive
  vars.set('--destructive', destructiveColors.destructive)
  vars.set('--destructive-foreground', destructiveColors.destructiveForeground)

  // ── Single-pass DOM write ─────────────────────────────────────────────────
  // Remove stale optional accent layers first
  const optionalSecondary = ['--primary-secondary', '--primary-secondary-foreground', '--accent-secondary', '--accent-secondary-foreground', '--ring-secondary']
  const optionalTertiary = ['--primary-tertiary', '--primary-tertiary-foreground', '--accent-tertiary', '--accent-tertiary-foreground', '--ring-tertiary']
  if (!secondaryAccentValues) optionalSecondary.forEach((k) => root.style.removeProperty(k))
  if (!tertiaryAccentValues) optionalTertiary.forEach((k) => root.style.removeProperty(k))

  // Remove legacy surface properties
  root.style.removeProperty('--aetheris-surface')
  root.style.removeProperty('--aetheris-surface-flat')
  root.style.removeProperty('--aetheris-surface-gradient')

  // Apply all variables in one batch
  vars.forEach((value, key) => {
    root.style.setProperty(key, value)
  })

  // Body background (needed for overscroll areas)
  if (document.body) {
    document.body.style.backgroundColor = `hsl(${surfaceValues.background})`
  }

  // ── Meta theme-color from actual surface background (M5) ──────────────────
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', hslStringToHex(surfaceValues.background))
  }

  // Preloader bg/color are intentionally NOT written here — they are only needed
  // during the initial page load (FOUC script) and are set once during initialize().
}
