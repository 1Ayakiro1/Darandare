import { startTransition, useRef, useState, useMemo, useEffect } from 'react'
import {
  CheckCircle,
  CaretDown,
  CaretUp,
  Copy,
  Download,
  ArrowCounterClockwise,
  Trash,
  X,
  Palette,
  Sliders,
  Sparkle,
  TextT,
  CircleHalf,
  SquaresFour,
  Lightning,
  Circle,
  Minus,
} from '@phosphor-icons/react'
import { PillsGroup } from '@/components/ui/pills-group'
import { themeModeOptions } from '@/pages/settings/settingsConstants'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import {
  useThemeStore,
  buildCustomAccentOption,
  DEFAULT_RADIUS,
  DEFAULT_PREFERENCES,
  TYPOGRAPHY_SCALES,
  getThemeCSSVars,
  getResolvedThemeFromDOM,
} from '@/stores/themeStore'
import type {
  TypographyScale,
  ContrastMode,
  DepthStyle,
  MotionPreference,
  SurfaceStyle,
  AccentColor,
} from '@/types/theme'
// Import preset data directly — avoids pulling them through themeStore re-exports
import { ACCENT_COLOR_PRESETS } from '@/theme/accentPresets'
import { SURFACE_PRESETS } from '@/theme/surfacePresets'

// Helper functions
const getAccentGroups = (t: (key: string) => string): Array<{ id: string; label: string; description: string; accents: AccentColor[] }> => [
  {
    id: 'vivid',
    label: t('settings.appearance.accentGroups.vivid.label') || 'Vivid energy',
    description: t('settings.appearance.accentGroups.vivid.description') || 'High-contrast tones that stand out in busy layouts.',
    accents: ['red', 'crimson', 'ruby', 'scarlet', 'cherry', 'burgundy', 'wine', 'maroon', 'vermillion', 'magenta', 'fuchsia', 'violet', 'indigo', 'cobalt', 'azure'],
  },
  {
    id: 'botanical',
    label: t('settings.appearance.accentGroups.botanical.label') || 'Fresh & botanical',
    description: t('settings.appearance.accentGroups.botanical.description') || 'Nature-inspired greens and blues suited to calm products.',
    accents: ['cyan', 'turquoise', 'seafoam', 'teal', 'emerald', 'mint', 'green', 'forest', 'sage', 'olive', 'chartreuse', 'jade', 'moss-green', 'aqua', 'cerulean', 'sapphire'],
  },
  {
    id: 'warm',
    label: t('settings.appearance.accentGroups.warm.label') || 'Warm & welcoming',
    description: t('settings.appearance.accentGroups.warm.description') || 'Sunset oranges and blush tones for storytelling moments.',
    accents: ['rose', 'peach', 'coral', 'sunset', 'brown', 'bronze', 'amber', 'saffron', 'gold', 'salmon', 'honey', 'butter', 'canary', 'lemon', 'tangerine', 'apricot', 'copper', 'rust', 'khaki', 'tan', 'beige', 'vanilla', 'champagne'],
  },
  {
    id: 'cool',
    label: t('settings.appearance.accentGroups.cool.label') || 'Cool & calm',
    description: t('settings.appearance.accentGroups.cool.description') || 'Serene blues and purples for peaceful interfaces.',
    accents: ['orchid', 'plum', 'lavender', 'purple', 'navy', 'blue', 'ocean', 'sky', 'cerulean', 'sapphire', 'royal', 'periwinkle', 'amethyst', 'mauve', 'lilac', 'wisteria', 'aqua'],
  },
  {
    id: 'muted',
    label: t('settings.appearance.accentGroups.muted.label') || 'Sophisticated neutrals',
    description: t('settings.appearance.accentGroups.muted.description') || 'Soft plums and greys that stay out of the way.',
    accents: ['pure', 'silver', 'mono', 'graphite', 'platinum', 'titanium', 'steel', 'iron', 'chrome', 'nickel', 'pewter', 'brass', 'aluminum'],
  },
  {
    id: 'playful',
    label: t('settings.appearance.accentGroups.playful.label') || 'Playful & vibrant',
    description: t('settings.appearance.accentGroups.playful.description') || 'Bright, fun colors for energetic and creative spaces.',
    accents: ['pink', 'lime', 'yellow', 'orange', 'neon-pink', 'neon-green', 'neon-blue', 'neon-yellow', 'neon-cyan', 'neon-orange', 'neon-purple', 'pastel-pink', 'pastel-blue', 'pastel-green', 'pastel-yellow', 'pastel-purple', 'pastel-orange'],
  },
]

const getSurfaceGroups = (t: (key: string) => string): Array<{ id: string; label: string; description: string; palettes: SurfaceStyle[] }> => [
  {
    id: 'luminous',
    label: t('settings.appearance.surfaceGroups.luminous.label') || 'Bright & airy',
    description: t('settings.appearance.surfaceGroups.luminous.description') || 'High-key canvases for daylight dashboards.',
    palettes: ['snow', 'ivory', 'cream', 'daylight', 'geometrydash', 'glacier', 'zenith', 'harbor', 'lumen', 'pearl', 'cloud', 'moonlight', 'luxury', 'tropical', 'marble', 'granite', 'quartz', 'crystal', 'diamond', 'opal', 'starlight', 'firelight', 'candlelight'],
  },
  {
    id: 'earthy',
    label: t('settings.appearance.surfaceGroups.earthy.label') || 'Warm & grounded',
    description: t('settings.appearance.surfaceGroups.earthy.description') || 'Organic neutrals for writing-led experiences.',
    palettes: ['canyon', 'terracotta', 'csgo', 'ember', 'terraria', 'sunset', 'sand', 'minecraft', 'moss', 'wood', 'oak', 'mahogany', 'cherrywood', 'maple', 'desert', 'valley', 'meadow', 'garden'],
  },
  {
    id: 'expressive',
    label: t('settings.appearance.surfaceGroups.expressive.label') || 'Soft & expressive',
    description: t('settings.appearance.surfaceGroups.expressive.description') || 'Gradient-ready palettes with gentle colour cast.',
    palettes: ['aurora', 'mist', 'fog', 'smoke', 'nebula', 'twilight', 'cyberpunk', 'solstice', 'neon', 'laser', 'plasma', 'hologram', 'matrix', 'cyber', 'retro', 'vintage'],
  },
  {
    id: 'neutral',
    label: t('settings.appearance.surfaceGroups.neutral.label') || 'Neutral greys',
    description: t('settings.appearance.surfaceGroups.neutral.description') || 'Versatile grey tones for professional interfaces.',
    palettes: ['default', 'ash', 'slate', 'charcoal', 'stone', 'city', 'urban', 'library', 'museum', 'gallery', 'studio'],
  },
  {
    id: 'deep',
    label: t('settings.appearance.surfaceGroups.deep.label') || 'Deep focus',
    description: t('settings.appearance.surfaceGroups.deep.description') || 'Immersive dark surfaces for reading in low light.',
    palettes: ['midnight', 'obsidian', 'noir', 'dota', 'onyx', 'shadow', 'storm', 'abyss', 'deep', 'pitch', 'coal', 'jet', 'carbon', 'void', 'nightfall', 'inkwell', 'eclipse', 'cosmos', 'fnaf-dark', 'outlast-horror', 'phasmophobia-eerie'],
  },
  {
    id: 'nature',
    label: t('settings.appearance.surfaceGroups.nature.label') || 'Nature & landscapes',
    description: t('settings.appearance.surfaceGroups.nature.description') || 'Natural environments and landscapes.',
    palettes: ['arctic', 'jungle', 'lake', 'river', 'beach', 'mountain', 'garden'],
  },
  {
    id: 'premium',
    label: t('settings.appearance.surfaceGroups.premium.label') || 'Premium & elegant',
    description: t('settings.appearance.surfaceGroups.premium.description') || 'Luxurious and sophisticated surfaces.',
    palettes: ['premium', 'royal', 'elegant', 'sophisticated', 'velvet', 'silk', 'leather'],
  },
  {
    id: 'gaming',
    label: t('settings.appearance.surfaceGroups.gaming.label') || 'Gaming & anime',
    description: t('settings.appearance.surfaceGroups.gaming.description') || 'Gaming and anime-inspired surfaces.',
    palettes: ['jujutsu-kaisen', 'one-piece-joy', '90s-muted', 'programming-terminal'],
  },
]

export interface ThemeBuilderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isMobile?: boolean
  customThemes?: CustomTheme[]
  onSaveTheme?: (theme: CustomTheme) => void
  onDeleteTheme?: (themeId: string) => void
}

interface CustomTheme {
  id: string
  name: string
  description?: string
  accent: AccentColor
  secondaryAccent?: AccentColor
  tertiaryAccent?: AccentColor
  surface: SurfaceStyle
  radius: number
  typography: TypographyScale
  contrast: ContrastMode
  density: number
  depth: DepthStyle
  motion: MotionPreference
}

export function ThemeBuilderModal({ open, onOpenChange, isMobile = false, customThemes: externalCustomThemes, onSaveTheme: externalOnSaveTheme, onDeleteTheme: externalOnDeleteTheme }: ThemeBuilderModalProps) {
  const { t } = useTranslation()

  // Theme store — granular selectors to avoid full-store re-renders
  const accent = useThemeStore((s) => s.accent)
  const setAccent = useThemeStore((s) => s.setAccent)
  const secondaryAccent = useThemeStore((s) => s.secondaryAccent)
  const setSecondaryAccent = useThemeStore((s) => s.setSecondaryAccent)
  const tertiaryAccent = useThemeStore((s) => s.tertiaryAccent)
  const setTertiaryAccent = useThemeStore((s) => s.setTertiaryAccent)
  const surface = useThemeStore((s) => s.surface)
  const setSurface = useThemeStore((s) => s.setSurface)
  const radius = useThemeStore((s) => s.radius)
  const setRadius = useThemeStore((s) => s.setRadius)
  const customAccent = useThemeStore((s) => s.customAccent)
  const setCustomAccentColor = useThemeStore((s) => s.setCustomAccentColor)
  const typography = useThemeStore((s) => s.typography)
  const setTypography = useThemeStore((s) => s.setTypography)
  const contrast = useThemeStore((s) => s.contrast)
  const setContrast = useThemeStore((s) => s.setContrast)
  const density = useThemeStore((s) => s.density)
  const setDensity = useThemeStore((s) => s.setDensity)
  const depth = useThemeStore((s) => s.depth)
  const setDepth = useThemeStore((s) => s.setDepth)
  const motion = useThemeStore((s) => s.motion)
  const setMotion = useThemeStore((s) => s.setMotion)
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)
  // Re-render when theme changes. Use store theme for swatches so "Light" always shows light variant (avoids DOM race).
  const themeMode = useThemeStore((s) => s.theme)
  const resolvedTheme =
    themeMode === 'system'
      ? (typeof document !== 'undefined' ? getResolvedThemeFromDOM() : 'light')
      : themeMode === 'dark'
        ? 'dark'
        : 'light'

  // Local state
  const [isAccentDropdownOpen, setIsAccentDropdownOpen] = useState(false)
  const [isSurfaceDropdownOpen, setIsSurfaceDropdownOpen] = useState(false)
  const [themeName, setThemeName] = useState('')
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [importValue, setImportValue] = useState('')
  // Use external customThemes if provided, otherwise manage internally
  const [internalCustomThemes, setInternalCustomThemes] = useState<CustomTheme[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('aetheris-custom-themes')
      return saved ? JSON.parse(saved) : []
    }
    return []
  })
  
  const customThemes = externalCustomThemes ?? internalCustomThemes
  const setCustomThemes = (themes: CustomTheme[] | ((prev: CustomTheme[]) => CustomTheme[])) => {
    if (!externalCustomThemes) {
      setInternalCustomThemes(themes)
    }
  }

  // Refs for click-outside detection
  const accentDropdownRef = useRef<HTMLDivElement>(null)
  const surfaceDropdownRef = useRef<HTMLDivElement>(null)

  // Click outside handlers
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accentDropdownRef.current && !accentDropdownRef.current.contains(event.target as Node)) {
        setIsAccentDropdownOpen(false)
      }
      if (surfaceDropdownRef.current && !surfaceDropdownRef.current.contains(event.target as Node)) {
        setIsSurfaceDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Memoized options
  const accentOptions = useMemo(() => {
    return ACCENT_COLOR_PRESETS.map((preset) => ({
      value: preset.value,
      label: preset.label,
      description: preset.description,
      tone: preset.values[resolvedTheme].primary,
      gradient: `linear-gradient(135deg, hsl(${preset.values.light.primary}) 0%, hsl(${preset.values.dark.primary}) 100%)`,
    }))
  }, [resolvedTheme])

  const accentOptionsByValue = useMemo(() => {
    return Object.fromEntries(accentOptions.map((o) => [o.value, o])) as Record<string, (typeof accentOptions)[number]>
  }, [accentOptions])

  const customAccentOption = useMemo(() => {
    const opt = buildCustomAccentOption(customAccent)
    return { ...opt, tone: opt.values[resolvedTheme].primary }
  }, [customAccent, resolvedTheme])

  const surfaceOptions = useMemo(() => {
    return Object.entries(SURFACE_PRESETS)
      .filter((entry): entry is [SurfaceStyle, NonNullable<typeof SURFACE_PRESETS[SurfaceStyle]>] => entry[1] != null)
      .map(([key, preset]) => ({
        value: key as SurfaceStyle,
        label: preset.label,
        description: preset.description,
        tone: preset.values[resolvedTheme],
      }))
  }, [resolvedTheme])

  const surfaceOptionsByValue = useMemo(() => {
    return Object.fromEntries(surfaceOptions.map((o) => [o.value, o])) as Record<SurfaceStyle, (typeof surfaceOptions)[number]>
  }, [surfaceOptions])

  const activeAccent = accentOptionsByValue[accent] ?? customAccentOption
  const activeSurface = surfaceOptionsByValue[surface]
  const radiusIsDefault = Math.abs(radius - DEFAULT_RADIUS) < 0.01

  // Typography options (short labels)
  const typographyOptions = useMemo(() => [
    { value: 'default' as TypographyScale, label: 'M' },
    { value: 'comfortable' as TypographyScale, label: 'L' },
    { value: 'compact' as TypographyScale, label: 'S' },
  ], [])

  const contrastOptions = useMemo(() => [
    { value: 'standard' as ContrastMode, label: t('common.off') || 'Off' },
    { value: 'bold' as ContrastMode, label: t('common.on') || 'On' },
  ], [t])

  const depthOptions = useMemo(() => [
    { value: 'flat' as DepthStyle, label: '0' },
    { value: 'soft' as DepthStyle, label: '1' },
    { value: 'elevated' as DepthStyle, label: '2' },
  ], [])

  const motionOptions = useMemo(() => [
    { value: 'default' as MotionPreference, label: t('common.on') || 'On' },
    { value: 'reduced' as MotionPreference, label: t('common.off') || 'Off' },
  ], [t])

  const typographyLabel = useMemo(() => {
    return TYPOGRAPHY_SCALES[typography]?.label ?? typography
  }, [typography])

  const densityLabel = useMemo(() => {
    const pct = Math.round((density - 1) * 100)
    return pct === 0 ? t('settings.appearance.default') || 'Default' : pct > 0 ? ` + ${pct}%` : ` - ${Math.abs(pct)}%`
  }, [density, t])

  // Handlers — сброс к единой «теме по умолчанию» (DEFAULT_PREFERENCES = первый заход и карточка в галерее)
  const handleResetToDefault = () => {
    setAccent(DEFAULT_PREFERENCES.accent)
    setSecondaryAccent(null)
    setTertiaryAccent(null)
    setSurface(DEFAULT_PREFERENCES.surface)
    setRadius(DEFAULT_PREFERENCES.radius)
    setTypography(DEFAULT_PREFERENCES.typography)
    setContrast(DEFAULT_PREFERENCES.contrast)
    setDensity(DEFAULT_PREFERENCES.density)
    setDepth(DEFAULT_PREFERENCES.depth)
    setMotion(DEFAULT_PREFERENCES.motion)
  }

  const handleCreateTheme = () => {
    if (!themeName.trim()) {
      toast.error(t('settings.appearance.enterThemeName') || 'Enter a theme name')
      return
    }

    const newTheme: CustomTheme = {
      id: `custom-${Date.now()}`,
      name: themeName.trim(),
      accent,
      secondaryAccent: secondaryAccent ?? undefined,
      tertiaryAccent: tertiaryAccent ?? undefined,
      surface,
      radius,
      typography,
      contrast,
      density,
      depth,
      motion,
    }

    if (externalOnSaveTheme) {
      externalOnSaveTheme(newTheme)
    } else {
      const updated = [...customThemes, newTheme]
      setCustomThemes(updated)
      localStorage.setItem('aetheris-custom-themes', JSON.stringify(updated))
    }
    setThemeName('')
    toast.success(t('settings.appearance.themeCreated') || 'Theme created')
  }

  const handleDeleteTheme = (id: string) => {
    if (externalOnDeleteTheme) {
      externalOnDeleteTheme(id)
    } else {
      const updated = customThemes.filter((theme) => theme.id !== id)
      setCustomThemes(updated)
      localStorage.setItem('aetheris-custom-themes', JSON.stringify(updated))
      toast.success(t('settings.appearance.themeDeleted') || 'Theme deleted')
    }
  }

  const applyTheme = useThemeStore((s) => s.applyTheme)
  const handleApplyCustomTheme = (theme: CustomTheme) => {
    startTransition(() => {
      applyTheme({
        id: theme.id,
        accent: theme.accent,
        secondaryAccent: theme.secondaryAccent,
        tertiaryAccent: theme.tertiaryAccent,
        surface: theme.surface,
        radius: theme.radius,
        typography: theme.typography,
        contrast: theme.contrast,
        depth: theme.depth,
        motion: theme.motion,
      })
    })
    toast.success(t('settings.appearance.themeApplied') || 'Theme applied')
  }

  const handleImport = () => {
    try {
      const config = JSON.parse(importValue)
      if (config.accent) setAccent(config.accent)
      if (config.surface) setSurface(config.surface)
      if (config.radius !== undefined) setRadius(config.radius)
      if (config.typography) setTypography(config.typography)
      if (config.contrast) setContrast(config.contrast)
      if (config.density !== undefined) setDensity(config.density)
      if (config.depth) setDepth(config.depth)
      if (config.motion) setMotion(config.motion)
      setShowImportDialog(false)
      setImportValue('')
      toast.success(t('settings.appearance.themeImported') || 'Theme imported')
    } catch {
      toast.error(t('settings.appearance.invalidJson') || 'Invalid JSON')
    }
  }

  const themeState = useThemeStore((s) => s)
  const themeVarsStyle = getThemeCSSVars(themeState)

  const content = (
    <div className="flex flex-col h-full overflow-hidden" style={themeVarsStyle}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.appearance.themeBuilder') || 'Theme Builder'}</h2>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleResetToDefault} className="gap-1.5 h-8 shrink-0">
            <ArrowCounterClockwise size={14} className="shrink-0" />
            <span className="hidden sm:inline">{t('settings.appearance.resetToDefault') || 'Reset'}</span>
          </Button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
            style={{ minWidth: 32, minHeight: 32 }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 pb-6 space-y-6">
        {/* Theme Mode — switch Light/Dark here to see accent swatches adapt */}
        <section className="space-y-2">
          <Label className="text-sm font-semibold">{t('settings.appearance.themeMode') || 'Theme Mode'}</Label>
          <PillsGroup
            key={resolvedTheme}
            layoutId="theme-builder-mode-pill"
            value={theme}
            onChange={setTheme}
            unselectedVariant="card"
            options={themeModeOptions.map((opt) => ({
              value: opt.value,
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <opt.icon className="h-3.5 w-3.5" />
                  {t(`settings.appearance.${opt.value}`)}
                </span>
              ),
            }))}
            align="start"
            inline
            compact
            className="!mb-0"
          />
        </section>

        <Separator />

        {/* Accent Color Section */}
        <section className="space-y-2">
          <Label className="text-sm font-semibold">{t('settings.appearance.accentColor') || 'Accent Color'}</Label>
          <div ref={accentDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsAccentDropdownOpen(!isAccentDropdownOpen)}
              className="w-full flex items-center justify-between px-3 py-2.5 border border-border/60 bg-surface-subtle hover:bg-surface-hover transition-colors text-left rounded-lg"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="block size-6 rounded-full shadow-sm ring-1 ring-border/40 shrink-0" style={{ background: `hsl(${activeAccent?.tone ?? '221.2 83.2% 53.3%'})` }} />
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="text-sm font-semibold truncate">{activeAccent?.label ?? t('settings.appearance.custom')}</span>
                  <span className="text-xs text-muted-foreground truncate">{t('settings.appearance.clickToChangeAccent') || 'Click to change'}</span>
                </div>
              </div>
              {isAccentDropdownOpen ? <CaretUp size={16} className="text-muted-foreground shrink-0" /> : <CaretDown size={16} className="text-muted-foreground shrink-0" />}
            </button>
            {isAccentDropdownOpen && (
              <div key={`accent-list-${resolvedTheme}`} className="absolute top-full left-0 right-0 mt-2 p-4 border border-border/60 bg-popover text-popover-foreground shadow-lg z-50 max-h-[50vh] overflow-y-auto rounded-lg animate-in fade-in-0 zoom-in-95 duration-200">
                <div className="space-y-4">
                  {getAccentGroups(t).map((group) => {
                    const groupAccents = group.accents.map((value) => accentOptionsByValue[value]).filter(Boolean)
                    if (groupAccents.length === 0) return null
                    return (
                      <div key={group.id} className="space-y-2">
                        <p className="text-xs font-semibold text-foreground">{group.label}</p>
                        <div className="flex flex-wrap gap-2">
                          {groupAccents.map((option) => (
                            <Tooltip key={option.value} delayDuration={50}>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => { setAccent(option.value); setIsAccentDropdownOpen(false) }}
                                  className={cn(
                                    'size-8 rounded-full shadow-sm ring-1 ring-border/40 transition-all hover:scale-110',
                                    accent === option.value && 'ring-2 ring-primary ring-offset-2'
                                  )}
                                  style={{ background: `hsl(${option.tone})` }}
                                />
                              </TooltipTrigger>
                              <TooltipContent side="bottom">{option.label}</TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        <Separator />

        {/* Surface Palette Section */}
        <section className="space-y-2">
          <Label className="text-sm font-semibold">{t('settings.appearance.surfacePalette') || 'Surface Palette'}</Label>
          <div ref={surfaceDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsSurfaceDropdownOpen(!isSurfaceDropdownOpen)}
              className="w-full flex items-center justify-between px-3 py-2.5 border border-border/60 bg-surface-subtle hover:bg-surface-hover transition-colors text-left rounded-lg"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="block size-6 rounded-md shadow-sm ring-1 ring-border/40 shrink-0" style={{ backgroundColor: activeSurface ? `hsl(${activeSurface.tone.background})` : 'hsl(var(--background))' }} />
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="text-sm font-semibold truncate">{activeSurface?.label ?? t('settings.appearance.custom')}</span>
                  <span className="text-xs text-muted-foreground truncate">{t('settings.appearance.clickToChangeSurface') || 'Click to change'}</span>
                </div>
              </div>
              {isSurfaceDropdownOpen ? <CaretUp size={16} className="text-muted-foreground shrink-0" /> : <CaretDown size={16} className="text-muted-foreground shrink-0" />}
            </button>
            {isSurfaceDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 p-4 border border-border/60 bg-popover text-popover-foreground shadow-lg z-50 max-h-[50vh] overflow-y-auto rounded-lg animate-in fade-in-0 zoom-in-95 duration-200">
                <div className="space-y-4">
                  {getSurfaceGroups(t).map((group) => {
                    const palettes = group.palettes.map((value) => surfaceOptionsByValue[value]).filter(Boolean)
                    if (palettes.length === 0) return null
                    return (
                      <div key={group.id} className="space-y-2">
                        <p className="text-xs font-semibold text-foreground">{group.label}</p>
                        <div className="flex flex-wrap gap-2">
                          {palettes.map((option) => (
                            <Tooltip key={option.value} delayDuration={50}>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => { setSurface(option.value); setIsSurfaceDropdownOpen(false) }}
                                  className={cn(
                                    'size-8 rounded-md shadow-sm ring-1 ring-border/40 transition-all hover:scale-110',
                                    surface === option.value && 'ring-2 ring-primary ring-offset-2'
                                  )}
                                  style={{ backgroundColor: `hsl(${option.tone.background})` }}
                                />
                              </TooltipTrigger>
                              <TooltipContent side="bottom">{option.label}</TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        <Separator />

        {/* Corner Sharpness (Radius) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">
              {t('settings.appearance.cornerSharpness') || 'Corner Sharpness'} <span className="font-normal text-muted-foreground">({Math.round(radius * 16)}px)</span>
            </Label>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setRadius(DEFAULT_RADIUS)} disabled={radiusIsDefault}>
              <ArrowCounterClockwise size={14} />
            </Button>
          </div>
          <Slider value={[radius]} min={0} max={2} step={0.05} onValueChange={(value) => setRadius(value[0] ?? radius)} />
        </section>

        <Separator />

        {/* Quick Settings - Simple rows */}
        <section className="space-y-3">
          {/* Typography - segmented control */}
          <div className="flex items-center justify-between">
            <Label className="text-sm">{t('settings.appearance.typographyScale') || 'Text Size'}</Label>
            <div className="flex gap-1">
              {typographyOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTypography(option.value)}
                  className={cn(
                    'w-8 h-8 rounded-md text-xs font-semibold transition-colors',
                    typography === option.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/30 text-muted-foreground hover:bg-muted/50'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Depth - segmented control */}
          <div className="flex items-center justify-between">
            <Label className="text-sm">{t('settings.appearance.depthShadows') || 'Shadows'}</Label>
            <div className="flex gap-1">
              {depthOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDepth(option.value)}
                  className={cn(
                    'w-8 h-8 rounded-md text-xs font-semibold transition-colors',
                    depth === option.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/30 text-muted-foreground hover:bg-muted/50'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Contrast - toggle */}
          <div className="flex items-center justify-between">
            <Label className="text-sm">{t('settings.appearance.contrastTitle') || 'High Contrast'}</Label>
            <Switch
              checked={contrast === 'bold'}
              onCheckedChange={(checked) => setContrast(checked ? 'bold' : 'standard')}
            />
          </div>

          {/* Motion - toggle */}
          <div className="flex items-center justify-between">
            <Label className="text-sm">{t('settings.appearance.motionTitle') || 'Animations'}</Label>
            <Switch
              checked={motion === 'default'}
              onCheckedChange={(checked) => setMotion(checked ? 'default' : 'reduced')}
            />
          </div>
        </section>

        <Separator />

        {/* Content Density */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">{t('settings.appearance.density') || 'Density'} <span className="font-normal text-muted-foreground">({densityLabel})</span></Label>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDensity(1)} disabled={density === 1}>
              <ArrowCounterClockwise size={14} />
            </Button>
          </div>
          <Slider value={[density]} min={0.85} max={1.15} step={0.01} onValueChange={(value) => setDensity(value[0] ?? density)} />
        </section>

        <Separator />

        {/* Create Theme Section */}
        <section className="space-y-2">
          <Label className="text-sm font-semibold">{t('settings.appearance.createTheme') || 'Create Theme'}</Label>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                value={themeName}
                onChange={(e) => setThemeName(e.target.value)}
                placeholder={t('settings.appearance.myCustomTheme') || 'My custom theme'}
                maxLength={40}
                className="h-10 pr-12"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{themeName.length}/40</span>
            </div>
            <Button onClick={handleCreateTheme} className="h-10">
              <CheckCircle size={16} className="mr-2" />
              {t('settings.appearance.create') || 'Create'}
            </Button>
          </div>
        </section>

        {/* Import/Export */}
        <section className="space-y-2">
          <Label className="text-sm font-semibold">{t('settings.appearance.importExport') || 'Import / Export'}</Label>
          <div className="flex flex-row max-[280px]:flex-col gap-2">
            <Button variant="outline" className="flex-1 h-10 min-w-0" onClick={() => setShowImportDialog(true)}>
              <Download className="h-4 w-4 mr-2 shrink-0" />
              <span>{t('settings.appearance.importButton') || t('settings.appearance.importJson')?.replace(/ JSON$/i, '') || 'Import'}</span>
            </Button>
            <Button
              variant="outline"
              className="flex-1 h-10 min-w-0"
              onClick={() => {
                const config = { accent, surface, radius, typography, contrast, density, depth, motion }
                navigator.clipboard.writeText(JSON.stringify(config, null, 2))
                toast.success(t('settings.appearance.themeExported') || 'Exported')
              }}
            >
              <Copy className="h-4 w-4 mr-2 shrink-0" />
              <span>{t('settings.appearance.exportButton') || t('settings.appearance.exportJson')?.replace(/ JSON$/i, '') || 'Export'}</span>
            </Button>
          </div>
        </section>

        {/* Custom Themes */}
        {customThemes.length > 0 && (
          <section className="space-y-2">
            <Label className="text-sm font-semibold">{t('settings.appearance.themeGroups.yourThemes') || 'Your Themes'} <span className="font-normal text-muted-foreground">({customThemes.length})</span></Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {customThemes.map((theme) => {
                const themeAccent = accentOptionsByValue[theme.accent]
                const themeSurface = surfaceOptionsByValue[theme.surface]
                const allAccents = [theme.accent, theme.secondaryAccent, theme.tertiaryAccent]
                  .filter((a): a is string => !!a)
                  .map((a) => accentOptionsByValue[a])
                  .filter(Boolean)
                
                return (
                  <div
                    key={theme.id}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-surface-subtle transition-colors group"
                  >
                    {/* Theme preview - matching AppearanceSettings style */}
                    <div
                      className="relative w-12 h-12 overflow-hidden shadow-sm shrink-0"
                      style={{
                        backgroundColor: themeSurface ? `hsl(${themeSurface.tone.background})` : 'hsl(var(--background))',
                        borderRadius: `${Math.max(4, theme.radius * 8)}px`,
                        border: `1px solid ${themeSurface ? `hsl(${themeSurface.tone.muted})` : 'hsl(var(--border))'}`,
                      }}
                    >
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            allAccents.length === 0
                              ? 'hsl(221.2 83.2% 53.3%)'
                              : allAccents.length === 1
                                ? `hsl(${allAccents[0].tone})`
                                : `linear-gradient(128deg, ${allAccents.flatMap((acc, i) => {
                                    const a = (i * 100) / allAccents.length
                                    const b = ((i + 1) * 100) / allAccents.length
                                    return [`hsl(${acc.tone}) ${a}%`, `hsl(${acc.tone}) ${b}%`]
                                  }).join(', ')})`,
                        }}
                      />
                      <div className="absolute bottom-0.5 right-0.5 flex gap-0.5">
                        {allAccents.slice(0, 3).map((acc, i) => (
                          <div
                            key={i}
                            className="rounded-full"
                            style={{
                              width: 3,
                              height: 3,
                              backgroundColor: `hsl(${acc.tone})`,
                              border: '1px solid rgba(255,255,255,0.3)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{theme.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {themeAccent?.label || theme.accent} · {themeSurface?.label || theme.surface}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleApplyCustomTheme(theme)}>
                        <CheckCircle size={16} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteTheme(theme.id)}>
                        <Trash size={16} />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </div>

      {/* Import Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings.appearance.importJson') || 'Import Theme'}</DialogTitle>
            <DialogDescription>{t('settings.appearance.pasteJsonConfig') || 'Paste JSON configuration'}</DialogDescription>
          </DialogHeader>
          <Input
            value={importValue}
            onChange={(e) => setImportValue(e.target.value)}
            placeholder='{"accent": "indigo", ...}'
            className="font-mono text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowImportDialog(false)}>{t('common.cancel') || 'Cancel'}</Button>
            <Button onClick={handleImport}>{t('settings.appearance.importJson') || 'Import'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )

  // Render as Drawer (vaul) on mobile, Dialog on desktop
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <Drawer.Content className="h-[96dvh] min-h-[92vh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
          <Drawer.Title className="sr-only">{t('settings.appearance.themeBuilder')}</Drawer.Title>
          <Drawer.Description className="sr-only">{t('settings.appearance.themeBuilderDescription')}</Drawer.Description>
          {content}
        </Drawer.Content>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
        <DialogHeader className="sr-only">
          <DialogTitle>{t('settings.appearance.themeBuilder')}</DialogTitle>
          <DialogDescription>{t('settings.appearance.themeBuilderDescription')}</DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  )
}
