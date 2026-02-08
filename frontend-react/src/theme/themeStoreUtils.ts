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
import { hslToOklchString, normalizeHex } from '@/theme/colorUtils'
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

  const legacyTheme = window.localStorage.getItem('theme')
  if (legacyTheme === 'dark' || legacyTheme === 'light') {
    return {
      ...DEFAULT_PREFERENCES,
      theme: legacyTheme,
    }
  }

  return { ...DEFAULT_PREFERENCES }
}

export function savePreferences(preferences: StoredPreferences) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  window.localStorage.setItem('theme', preferences.theme)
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

export function applyThemePreferences(state: ThemeState) {
  if (typeof document === 'undefined') return

  // Use requestAnimationFrame to batch DOM updates and prevent blocking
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

  root.classList.toggle('dark', actualResolved === 'dark')
  root.dataset.theme = state.theme
  root.dataset.surface = state.surface
  root.dataset.contrast = state.contrast
  root.dataset.depth = state.depth
  root.dataset.motion = state.motion
  root.dataset.typography = state.typography

  logger.debug('🎨 Setting dataset attributes:', {
    theme: state.theme,
    surface: state.surface,
    contrast: state.contrast,
    depth: state.depth,
    motion: state.motion,
    typography: state.typography,
    resolved: actualResolved,
    hasDarkClass: root.classList.contains('dark'),
  })

  const accentValues =
    state.accent === 'custom'
      ? getCustomAccentTones(state.customAccent)[actualResolved]
      : ACCENT_COLORS[state.accent as Exclude<AccentColor, 'custom'>].values[actualResolved]

  root.style.setProperty('--primary', accentValues.primary)
  root.style.setProperty('--primary-foreground', accentValues.primaryForeground)
  root.style.setProperty('--ring', accentValues.ring)
  root.style.setProperty('--accent', accentValues.accent)
  root.style.setProperty('--accent-foreground', accentValues.accentForeground)

  if (state.secondaryAccent) {
    const secondaryAccentValues =
      state.secondaryAccent === 'custom'
        ? getCustomAccentTones(state.customAccent)[actualResolved]
        : ACCENT_COLORS[state.secondaryAccent as Exclude<AccentColor, 'custom'>].values[actualResolved]
    root.style.setProperty('--primary-secondary', secondaryAccentValues.primary)
    root.style.setProperty('--primary-secondary-foreground', secondaryAccentValues.primaryForeground)
    root.style.setProperty('--accent-secondary', secondaryAccentValues.accent)
    root.style.setProperty('--accent-secondary-foreground', secondaryAccentValues.accentForeground)
    root.style.setProperty('--ring-secondary', secondaryAccentValues.ring)
  } else {
    root.style.removeProperty('--primary-secondary')
    root.style.removeProperty('--primary-secondary-foreground')
    root.style.removeProperty('--accent-secondary')
    root.style.removeProperty('--accent-secondary-foreground')
    root.style.removeProperty('--ring-secondary')
  }

  if (state.tertiaryAccent) {
    const tertiaryAccentValues =
      state.tertiaryAccent === 'custom'
        ? getCustomAccentTones(state.customAccent)[actualResolved]
        : ACCENT_COLORS[state.tertiaryAccent as Exclude<AccentColor, 'custom'>].values[actualResolved]
    root.style.setProperty('--primary-tertiary', tertiaryAccentValues.primary)
    root.style.setProperty('--primary-tertiary-foreground', tertiaryAccentValues.primaryForeground)
    root.style.setProperty('--accent-tertiary', tertiaryAccentValues.accent)
    root.style.setProperty('--accent-tertiary-foreground', tertiaryAccentValues.accentForeground)
    root.style.setProperty('--ring-tertiary', tertiaryAccentValues.ring)
  } else {
    root.style.removeProperty('--primary-tertiary')
    root.style.removeProperty('--primary-tertiary-foreground')
    root.style.removeProperty('--accent-tertiary')
    root.style.removeProperty('--accent-tertiary-foreground')
    root.style.removeProperty('--ring-tertiary')
  }

  root.style.setProperty('--radius', `${state.radius}rem`)

  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', actualResolved === 'dark' ? '#141414' : '#f2f2f2')
  }
  root.style.setProperty('--radius-xs', `min(${state.radius}rem, 0.375rem)`)
  root.style.setProperty('--radius-sm', `min(${state.radius}rem, 0.5rem)`)
  root.style.setProperty('--radius-md', `min(${state.radius}rem, 0.75rem)`)
  root.style.setProperty('--radius-lg', `${state.radius}rem`)
  const typographyScale = TYPOGRAPHY_SCALES[state.typography]?.scale ?? 1
  root.style.setProperty('--aetheris-font-scale', typographyScale.toString())
  root.style.setProperty('--aetheris-density', state.density.toString())

  root.style.removeProperty('--aetheris-surface')
  root.style.removeProperty('--aetheris-surface-flat')
  root.style.removeProperty('--aetheris-surface-gradient')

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
  root.style.setProperty('--background', surfaceValues.background)
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('aetheris:preloader-bg', surfaceValues.background)
    window.localStorage.setItem('aetheris:preloader-primary', accentValues.primary)
  }
  const foregroundColor = enhanceForeground(surfaceValues.foreground, isLight)
  root.style.setProperty('--foreground', foregroundColor)
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('aetheris:preloader-color', foregroundColor)
  }
  // Оживляем карточки и панели — светлые, с цветом
  const cardMuted = muteSurfaceForContrast(surfaceValues.card, isLight)
  root.style.setProperty('--card', cardMuted)
  root.style.setProperty('--card-foreground', enhanceForeground(surfaceValues.cardForeground, isLight))
  root.style.setProperty('--popover', muteSurfaceForContrast(surfaceValues.popover, isLight))
  root.style.setProperty('--popover-foreground', enhanceForeground(surfaceValues.popoverForeground, isLight))
  root.style.setProperty('--muted', lightenMuted(surfaceValues.muted, isLight))
  root.style.setProperty('--muted-foreground', surfaceValues.mutedForeground)
  // Семантические поверхности в OKLCH для ровного воспринимаемого тона (как на shadcn.io/theme).
  const surfaceSubtleHsl = mixHSL(surfaceValues.background, surfaceValues.muted, isLight ? 0.12 : 0.18)
  const surfaceHoverHsl = mixHSL(surfaceValues.background, surfaceValues.muted, isLight ? 0.22 : 0.28)
  root.style.setProperty('--surface-subtle', hslToOklchString(surfaceSubtleHsl))
  root.style.setProperty('--surface-hover', hslToOklchString(surfaceHoverHsl))
  root.style.setProperty('--secondary', lightenSurface(surfaceValues.secondary, isLight))
  root.style.setProperty('--secondary-foreground', surfaceValues.secondaryForeground)
  root.style.setProperty('--border', dimBorder(surfaceValues.border, isLight))
  root.style.setProperty('--input', lightenSurface(surfaceValues.input, isLight))

  // Сайдбар с живыми цветами
  root.style.setProperty('--sidebar-background', lightenMuted(surfaceValues.muted, isLight))
  root.style.setProperty('--sidebar-foreground', enhanceForeground(surfaceValues.foreground, isLight))
  root.style.setProperty('--sidebar-primary', accentValues.primary)
  root.style.setProperty('--sidebar-primary-foreground', accentValues.primaryForeground)
  root.style.setProperty('--sidebar-accent', lightenSurface(surfaceValues.secondary, isLight))
  root.style.setProperty('--sidebar-accent-foreground', surfaceValues.secondaryForeground)
  root.style.setProperty('--sidebar-border', dimBorder(surfaceValues.border, isLight))
  root.style.setProperty('--sidebar-ring', accentValues.ring)

  if (typeof document !== 'undefined' && document.body) {
    document.body.style.backgroundColor = `hsl(${surfaceValues.background})`
  }

  const destructiveColors = generateDestructiveColor(accentValues, actualResolved)
  root.style.setProperty('--destructive', destructiveColors.destructive)
  root.style.setProperty('--destructive-foreground', destructiveColors.destructiveForeground)
}
