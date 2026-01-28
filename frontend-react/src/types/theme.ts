/**
 * Типы и интерфейсы для темизации (themeStore, Appearance, пресеты).
 */

export type TypographyScale = 'default' | 'comfortable' | 'compact'
export type ContrastMode = 'standard' | 'bold'
export type DepthStyle = 'flat' | 'soft' | 'elevated' | 'hard'
export type MotionPreference = 'default' | 'reduced' | 'enhanced'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export type SurfaceStyle =
  | 'daylight'
  | 'lumen'
  | 'glacier'
  | 'harbor'
  | 'zenith'
  | 'sunset'
  | 'moss'
  | 'canyon'
  | 'terracotta'
  | 'mist'
  | 'nebula'
  | 'twilight'
  | 'aurora'
  | 'solstice'
  | 'midnight'
  | 'noir'
  | 'obsidian'
  | 'ember'
  | 'eclipse'
  | 'void'
  | 'inkwell'
  | 'cosmos'
  | 'nightfall'
  | 'onyx'
  | 'snow'
  | 'cream'
  | 'pearl'
  | 'ivory'
  | 'sand'
  | 'stone'
  | 'slate'
  | 'charcoal'
  | 'default'
  | 'ash'
  | 'smoke'
  | 'fog'
  | 'cloud'
  | 'storm'
  | 'shadow'
  | 'abyss'
  | 'deep'
  | 'pitch'
  | 'coal'
  | 'jet'
  | 'carbon'
  | 'cyberpunk'
  | 'minecraft'
  | 'csgo'
  | 'dota'
  | 'terraria'
  | 'geometrydash'
  | 'marble'
  | 'granite'
  | 'quartz'
  | 'crystal'
  | 'diamond'
  | 'opal'
  | 'moonlight'
  | 'starlight'
  | 'firelight'
  | 'candlelight'
  | 'neon'
  | 'laser'
  | 'plasma'
  | 'hologram'
  | 'matrix'
  | 'cyber'
  | 'retro'
  | 'vintage'
  | 'tropical'
  | 'arctic'
  | 'desert'
  | 'jungle'
  | 'lake'
  | 'river'
  | 'beach'
  | 'mountain'
  | 'valley'
  | 'meadow'
  | 'garden'
  | 'city'
  | 'urban'
  | 'library'
  | 'museum'
  | 'gallery'
  | 'studio'
  | 'luxury'
  | 'premium'
  | 'royal'
  | 'elegant'
  | 'sophisticated'
  | 'velvet'
  | 'silk'
  | 'leather'
  | 'wood'
  | 'oak'
  | 'mahogany'
  | 'cherrywood'
  | 'maple'
  | 'fnaf-dark'
  | 'fnaf-bright'
  | 'fnaf-springtrap'
  | 'fnaf-nightmare'
  | 'fnaf-sister-location'
  | 'fnaf-pizzeria'
  | 'fnaf-ucn'
  | 'fnaf-help-wanted'
  | 'fnaf-security-breach'
  | 'fnaf-ruin'
  | 'fnaf-help-wanted-2'
  | 'outlast-horror'
  | 'phasmophobia-eerie'
  | 'jujutsu-kaisen'
  | 'one-piece-joy'
  | '90s-muted'
  | 'programming-terminal'
  | 'teardown-voxel'
  | 'dispatch-modern'
  | 'horror-dark'
  | 'terminal-green'
  | 'neon-cyber'
  | 'pastel-dream'
  | 'metallic-shine'
  | 'nature-forest'
  | 'ocean-deep'
  | 'sunset-warm'
  | 'moonlight-cool'
  | 'fire-passion'
  | 'ice-frozen'
  | 'storm-dramatic'
  | 'calm-serene'
  | 'energetic-vibrant'
  | 'minimal-clean'
  | 'luxury-gold'
  | 'tech-futuristic'
  | 'retro-vintage'
  | 'artistic-creative'
  | 'professional-corporate'
  | 'gaming-arcade'
  | 'anime-colorful'
  | 'horror-eerie'
  | 'festive-celebration'
  | 'mystical-magic'
  | 'industrial-raw'
  | 'organic-natural'
  | 'digital-pixel'
  | 'abstract-art'
  | 'classic-elegant'
  | 'modern-sleek'
  | 'rustic-wooden'
  | 'crystal-clear'
  | 'smoky-mysterious'
  | 'bright-sunny'
  | 'dark-moody'
  | 'colorful-rainbow'
  | 'monochrome-minimal'
  | 'one-piece-white'

export type AccentColor =
  | 'indigo'
  | 'violet'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'cyan'
  | 'mono'
  | 'peach'
  | 'azure'
  | 'cobalt'
  | 'magenta'
  | 'crimson'
  | 'plum'
  | 'orchid'
  | 'teal'
  | 'seafoam'
  | 'sage'
  | 'coral'
  | 'saffron'
  | 'sunset'
  | 'graphite'
  | 'pure'
  | 'lime'
  | 'mint'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'red'
  | 'brown'
  | 'gold'
  | 'silver'
  | 'bronze'
  | 'turquoise'
  | 'lavender'
  | 'fuchsia'
  | 'salmon'
  | 'olive'
  | 'navy'
  | 'sky'
  | 'forest'
  | 'ocean'
  | 'ruby'
  | 'scarlet'
  | 'cherry'
  | 'burgundy'
  | 'maroon'
  | 'carmine'
  | 'vermillion'
  | 'tangerine'
  | 'apricot'
  | 'honey'
  | 'butter'
  | 'canary'
  | 'lemon'
  | 'chartreuse'
  | 'jade'
  | 'aqua'
  | 'cerulean'
  | 'sapphire'
  | 'royal'
  | 'periwinkle'
  | 'amethyst'
  | 'mauve'
  | 'lilac'
  | 'wisteria'
  | 'wine'
  | 'copper'
  | 'rust'
  | 'khaki'
  | 'tan'
  | 'beige'
  | 'vanilla'
  | 'champagne'
  | 'platinum'
  | 'titanium'
  | 'steel'
  | 'iron'
  | 'charcoal'
  | 'slate'
  | 'snow'
  | 'cream'
  | 'neon-pink'
  | 'neon-green'
  | 'neon-blue'
  | 'neon-yellow'
  | 'neon-cyan'
  | 'neon-orange'
  | 'neon-purple'
  | 'moss-green'
  | 'earth-brown'
  | 'forest-deep'
  | 'river-blue'
  | 'chrome'
  | 'nickel'
  | 'pewter'
  | 'brass'
  | 'aluminum'
  | 'pastel-pink'
  | 'pastel-blue'
  | 'pastel-green'
  | 'pastel-yellow'
  | 'pastel-purple'
  | 'pastel-orange'
  | 'terminal-green'
  | 'horror-red'
  | 'fnaf-yellow'
  | 'outlast-dark'
  | 'jujutsu-purple'
  | 'one-piece-white'
  | 'balloon-red'
  | 'balloon-blue'
  | 'balloon-yellow'
  | 'luck-green'
  | 'towel-beige'
  | 'shit-brown'
  | 'programming-green'
  | 'phasmophobia-blue'
  | 'teardown-orange'
  | 'dispatch-blue'
  | '90s-muted'
  | 'electric-blue'
  | 'fire-orange'
  | 'ice-blue'
  | 'lava-red'
  | 'storm-gray'
  | 'sunshine-yellow'
  | 'moonlight-silver'
  | 'custom'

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
