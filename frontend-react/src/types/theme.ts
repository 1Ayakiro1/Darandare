/**
 * Типы и интерфейсы для темизации (themeStore, Appearance, пресеты).
 */

export type TypographyScale = 'default' | 'comfortable' | 'compact'
export type ContrastMode = 'standard' | 'bold'
export type DepthStyle = 'flat' | 'soft' | 'elevated' | 'hard'
export type MotionPreference = 'default' | 'reduced' | 'enhanced'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

/**
 * Surface style identifier. Validated at runtime against SURFACE_STYLE_VALUES
 * exported from '@/theme/surfacePresets'. Using `string` instead of a 170+ literal
 * union keeps the IDE fast and makes adding new surfaces a one-file change.
 */
export type SurfaceStyle = string & { readonly __brand?: 'SurfaceStyle' }

/**
 * Accent color identifier. Validated at runtime via `validateAccent()` in
 * themeStoreUtils against the keys of ACCENT_COLORS. 'custom' is a special value.
 */
export type AccentColor = string & { readonly __brand?: 'AccentColor' }

export interface AccentTone {
  primary: string
  primaryForeground: string
  accent: string
  accentForeground: string
  ring: string
  destructive?: string
  destructiveForeground?: string
}

export interface AccentConfig {
  label: string
  description: string
  preview: string
  values: Record<ResolvedTheme, AccentTone>
}

export interface CustomAccentColors {
  light: string
  dark: string
}

export interface AppearancePresetSettings {
  theme: ThemeMode
  accent: AccentColor
  surface: SurfaceStyle
  customAccent: CustomAccentColors
  radius: number
  typography: TypographyScale
  contrast: ContrastMode
  density: number
  depth: DepthStyle
  motion: MotionPreference
}

export interface AppearancePreset {
  id: string
  name: string
  createdAt: number
  settings: AppearancePresetSettings
}

export interface StoredPreferences {
  theme: ThemeMode
  accent: AccentColor
  secondaryAccent?: AccentColor
  tertiaryAccent?: AccentColor
  surface: SurfaceStyle
  radius: number
  customAccent: CustomAccentColors
  typography: TypographyScale
  contrast: ContrastMode
  density: number
  depth: DepthStyle
  motion: MotionPreference
  presets: AppearancePreset[]
  activeThemeId?: string
}

export interface ThemeState extends StoredPreferences {
  resolvedTheme: ResolvedTheme
  initialize: () => void
  setTheme: (mode: ThemeMode) => void
  setAccent: (accent: AccentColor) => void
  setSecondaryAccent: (accent: AccentColor | undefined) => void
  setTertiaryAccent: (accent: AccentColor | undefined) => void
  setSurface: (surface: SurfaceStyle) => void
  setRadius: (radius: number) => void
  setCustomAccentColor: (mode: ResolvedTheme, color: string) => void
  setTypography: (value: TypographyScale) => void
  setContrast: (value: ContrastMode) => void
  setDensity: (value: number) => void
  setDepth: (value: DepthStyle) => void
  setMotion: (value: MotionPreference) => void
  applyTheme: (params: {
    id?: string
    accent: AccentColor
    secondaryAccent?: AccentColor
    tertiaryAccent?: AccentColor
    surface: SurfaceStyle
    radius: number
    typography: TypographyScale
    contrast: ContrastMode
    depth: DepthStyle
    motion: MotionPreference
  }) => void
  savePreset: (name: string) => AppearancePreset | null
  deletePreset: (id: string) => void
  applyPreset: (id: string) => void
}

/** Конфиг пресета поверхности (light/dark) для SURFACE_PRESETS */
export interface SurfacePresetConfigLegacy {
  label: string
  description: string
  values: Record<
    ResolvedTheme,
    {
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
    }
  >
}
