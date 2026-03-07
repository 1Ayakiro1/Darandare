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
import { hslStringToHex, normalizeHex } from '@/theme/colorUtils'
import { ACCENT_COLORS, generateDestructiveColor, getCustomAccentTones } from '@/theme/accentPresets'
import { SURFACE_PRESETS, SURFACE_STYLE_VALUES } from '@/theme/surfacePresets'

const STORAGE_KEY = 'aetheris:appearance'

// Единая «тема по умолчанию»: первый заход, кнопка «Сбросить по умолчанию» и карточка в галерее тем.
// Требования продукта:
// - по умолчанию у всех включен ТЁМНЫЙ режим;
// - акцент по умолчанию — Pure (чёрно‑белый акцент);
// - surface по умолчанию — базовый нейтральный пресет (первый кружок в списке).
export const DEFAULT_PREFERENCES: StoredPreferences = {
  theme: 'dark',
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

/** Maximum number of user-created appearance presets to prevent localStorage bloat. */
export const MAX_PRESETS = 20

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

/**
 * Read the currently applied theme from the document (source of truth for UI).
 * Use this for components that must show theme-adapted colors (e.g. accent swatches)
 * so they stay in sync with what's actually rendered, not just store state.
 */
export function getResolvedThemeFromDOM(): ResolvedTheme {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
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

      // Normalize top-level theme: previously 'system' был дефолтом.
      // Теперь хотим, чтобы все старые пользователи с theme === 'system'
      // автоматически переехали на DEFAULT_PREFERENCES.theme (light),
      // чтобы первый видимый режим был светлым, а не «зависим от ОС».
      const rawTheme = parsed.theme
      const normalizedTheme: ThemeMode =
        rawTheme === 'light' || rawTheme === 'dark' || rawTheme === 'system'
          ? rawTheme
          : DEFAULT_PREFERENCES.theme

      const base: StoredPreferences = {
        theme: normalizedTheme,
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

      // Миграция: если сохранённая тема была 'system', конвертируем её в новый
      // дефолт (сейчас 'light') и сразу записываем обратно, чтобы:
      // 1) стора и THEME_SCRIPT читали одно и то же значение;
      // 2) пользователь на всех экранах видел «Light» как выбранный режим.
      if (base.theme === 'system') {
        const migrated: StoredPreferences = { ...base, theme: DEFAULT_PREFERENCES.theme }
        savePreferencesImmediate(migrated)
        return migrated
      }

      return base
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
  const accentVars = getPreloaderAccentVars(preferences)
  if (accentVars) {
    window.localStorage.setItem('aetheris:preloader-primary', accentVars.primary)
    window.localStorage.setItem('aetheris:preloader-destructive', accentVars.destructive)
    window.localStorage.setItem('aetheris:preloader-destructive-foreground', accentVars.destructiveForeground)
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

// ─── Unified HSL adjustment helper (DRY — replaces 5 separate functions) ──────
/**
 * Tweaks an HSL component string ("H S% L%") by multiplying saturation and
 * shifting lightness. Returns a new HSL component string.
 *
 * Replaces: muteSurfaceForContrast, lightenMuted, dimBorder,
 *           lightenSurface, enhanceForeground.
 */
function tweakHSL(hsl: string, saturationFactor: number, lightnessShift: number): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return hsl
  const h = parts[0]
  const sMatch = parts[1].match(/^([\d.]+)%?$/)
  const s = sMatch ? parseFloat(sMatch[1]) : 0
  const lMatch = parts[2].match(/^([\d.]+)%?$/)
  if (!lMatch) return hsl
  const l = parseFloat(lMatch[1])
  if (Number.isNaN(l)) return hsl
  const newS = Math.min(100, Math.max(0, s * saturationFactor))
  const newL = Math.min(100, Math.max(0, l + lightnessShift))
  return `${h} ${newS.toFixed(1)}% ${newL.toFixed(1)}%`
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
 * Legacy fallback: add a temporary attribute that enables CSS transitions while
 * the theme switches, then remove it so hover/focus interactions stay instant.
 * Used only when the View Transitions API is unavailable.
 */
function enableLegacyTransition() {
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

/**
 * Compute --primary, --destructive, --destructive-foreground for the given preferences.
 * Used to cache these values for the critical head script (avoids FOUC on next load).
 * Returns null if accent cannot be resolved (e.g. invalid key).
 */
export function getPreloaderAccentVars(preferences: StoredPreferences): {
  primary: string
  destructive: string
  destructiveForeground: string
} | null {
  if (!validateAccent(preferences.accent)) return null
  const resolved: ResolvedTheme =
    preferences.theme === 'dark' || preferences.theme === 'light'
      ? preferences.theme
      : resolveTheme(preferences.theme)
  const accentValues = resolveAccentValues(
    preferences.accent,
    preferences.customAccent,
    resolved
  )
  if (!accentValues) return null
  const destructiveColors = generateDestructiveColor(accentValues, resolved)
  return {
    primary: accentValues.primary,
    destructive: destructiveColors.destructive,
    destructiveForeground: destructiveColors.destructiveForeground,
  }
}

// ─── Public entry point ───────────────────────────────────────────────────────
// Must run synchronously so DOM (dark class) is updated before React re-renders
// and Shiki parser calls getShikiTheme(). RAF previously caused a race where
// syntax highlighting stayed dark after theme toggle.
export function applyThemePreferences(state: ThemeState) {
  if (typeof document === 'undefined') return
  if ('startViewTransition' in document) {
    try {
      ;(document as any).startViewTransition(() => {
        applyThemePreferencesSync(state)
      })
      return
    } catch {
      // Fallback below if startViewTransition throws
    }
  }
  enableLegacyTransition()
  applyThemePreferencesSync(state)
}

/**
 * Build the same CSS variables map that applyThemePreferencesSync applies to document.
 * Used so portaled content (e.g. Dialog/Drawer) can re-apply theme vars on a wrapper
 * and always show correct light/dark colors regardless of inheritance quirks.
 */
export function getThemeCSSVars(state: ThemeState): Record<string, string> {
  const vars = buildThemeVarsMap(state)
  if (!vars) return {}
  const resolved = state.resolvedTheme === 'dark' ? 'dark' : 'light'
  return { ...Object.fromEntries(vars), colorScheme: resolved }
}

function buildThemeVarsMap(state: ThemeState): Map<string, string> | null {
  let actualResolved: ResolvedTheme = state.resolvedTheme
  if (!actualResolved || (actualResolved !== 'light' && actualResolved !== 'dark')) {
    actualResolved = 'light'
  }

  const accentValues = resolveAccentValues(state.accent, state.customAccent, actualResolved)
  if (!accentValues) return null

  const secondaryAccentValues = resolveAccentValues(state.secondaryAccent, state.customAccent, actualResolved)
  const tertiaryAccentValues = resolveAccentValues(state.tertiaryAccent, state.customAccent, actualResolved)

  const surfacePreset = SURFACE_PRESETS[state.surface]
  if (!surfacePreset) return null

  let effectiveSurface = surfacePreset
  if (!surfacePreset.values?.[actualResolved]) {
    if (surfacePreset.values?.[actualResolved === 'light' ? 'dark' : 'light']) {
      const defaultPreset = SURFACE_PRESETS['default']
      if (defaultPreset?.values?.[actualResolved]) {
        effectiveSurface = defaultPreset
      } else {
        const fallbackMode = surfacePreset.values?.light ? 'light' : 'dark'
        actualResolved = fallbackMode as ResolvedTheme
      }
    }
  }

  let surfaceValues = effectiveSurface.values[actualResolved]
  if (!surfaceValues) return null
  if (state.contrast === 'bold') {
    surfaceValues = applyBoldContrast(surfaceValues, actualResolved)
  }

  const isLight = actualResolved === 'light'
  const destructiveColors = generateDestructiveColor(accentValues, actualResolved)
  const typographyScale = TYPOGRAPHY_SCALES[state.typography]?.scale ?? 1

  const mS  = (v: string) => tweakHSL(v, 1.0,  isLight ? 0 : 7)
  const lM  = (v: string) => tweakHSL(v, 1.0,  isLight ? -3 : 6)
  const dB  = (v: string) => tweakHSL(v, 0.85, isLight ? -5 : -3)
  const lS  = (v: string) => tweakHSL(v, 1.0,  isLight ? -2 : 5)
  const eFg = (v: string) => tweakHSL(v, 1.08, isLight ? -2 : 2)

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

  // Surface colors (using tweakHSL aliases)
  vars.set('--background', surfaceValues.background)
  vars.set('--foreground', eFg(surfaceValues.foreground))
  vars.set('--card', mS(surfaceValues.card))
  vars.set('--card-foreground', eFg(surfaceValues.cardForeground))
  vars.set('--popover', mS(surfaceValues.popover))
  vars.set('--popover-foreground', eFg(surfaceValues.popoverForeground))
  vars.set('--muted', lM(surfaceValues.muted))
  vars.set('--muted-foreground', surfaceValues.mutedForeground)
  // --surface-subtle and --surface-hover are now computed in CSS via color-mix()
  // from --background and --muted. See index.css for the rules.
  vars.set('--secondary', lS(surfaceValues.secondary))
  vars.set('--secondary-foreground', surfaceValues.secondaryForeground)
  vars.set('--border', dB(surfaceValues.border))
  vars.set('--input', lS(surfaceValues.input))

  // Sidebar
  vars.set('--sidebar-background', lM(surfaceValues.muted))
  vars.set('--sidebar-foreground', eFg(surfaceValues.foreground))
  vars.set('--sidebar-primary', accentValues.primary)
  vars.set('--sidebar-primary-foreground', accentValues.primaryForeground)
  vars.set('--sidebar-accent', lS(surfaceValues.secondary))
  vars.set('--sidebar-accent-foreground', surfaceValues.secondaryForeground)
  vars.set('--sidebar-border', dB(surfaceValues.border))
  vars.set('--sidebar-ring', accentValues.ring)

  // Destructive
  vars.set('--destructive', destructiveColors.destructive)
  vars.set('--destructive-foreground', destructiveColors.destructiveForeground)

  return vars
}

function applyThemePreferencesSync(state: ThemeState) {
  const root = document.documentElement
  let actualResolved: ResolvedTheme = state.resolvedTheme
  if (!actualResolved || (actualResolved !== 'light' && actualResolved !== 'dark')) {
    logger.error('❌ Invalid resolvedTheme:', actualResolved, 'Falling back to light')
    actualResolved = 'light'
  }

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

  const vars = buildThemeVarsMap(state)
  if (!vars) {
    logger.error('❌ buildThemeVarsMap returned null')
    return
  }

  const optionalSecondary = ['--primary-secondary', '--primary-secondary-foreground', '--accent-secondary', '--accent-secondary-foreground', '--ring-secondary']
  const optionalTertiary = ['--primary-tertiary', '--primary-tertiary-foreground', '--accent-tertiary', '--accent-tertiary-foreground', '--ring-tertiary']
  if (!state.secondaryAccent) optionalSecondary.forEach((k) => root.style.removeProperty(k))
  if (!state.tertiaryAccent) optionalTertiary.forEach((k) => root.style.removeProperty(k))

  root.style.removeProperty('--aetheris-surface')
  root.style.removeProperty('--aetheris-surface-flat')
  root.style.removeProperty('--aetheris-surface-gradient')

  vars.forEach((value, key) => {
    root.style.setProperty(key, value)
  })

  const backgroundValue = vars.get('--background')
  if (document.body && backgroundValue) {
    document.body.style.backgroundColor = `hsl(${backgroundValue})`
  }

  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColorMeta && backgroundValue) {
    themeColorMeta.setAttribute('content', hslStringToHex(backgroundValue))
  }
}
