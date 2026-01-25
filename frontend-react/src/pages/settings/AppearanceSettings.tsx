import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CornerDownRight,
  ChevronDown,
  ChevronUp,
  Crown,
  Download,
  Eye,
  EyeOff,
  Flame,
  Info,
  LayoutGrid,
  List,
  Monitor,
  Palette,
  RefreshCw,
  RotateCcw,
  Rows,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AppearanceOptionCard } from '@/components/settings/AppearanceOptionCard'
import { ThemesGallery } from '@/components/settings/ThemesGallery'
import type { ThemeData } from '@/components/settings/CompactThemeCard'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import {
  useThemeStore,
  ACCENT_COLOR_PRESETS,
  buildCustomAccentOption,
  DEFAULT_RADIUS,
  TYPOGRAPHY_SCALES,
  SURFACE_PRESETS,
  type TypographyScale,
  type ContrastMode,
  type DepthStyle,
  type MotionPreference,
  type SurfaceStyle,
  type AccentColor,
} from '@/stores/themeStore'
import { useViewModeStore } from '@/stores/viewModeStore'
import { themeModeOptions } from './settingsConstants'

const viewModeOptions = (t: (key: string) => string): Array<{
  value: 'default' | 'line' | 'square'
  label: string
  description: string
  icon: typeof Rows
}> => [
  {
    value: 'default',
    label: t('settings.appearance.standardCards') || 'Standard cards',
    description: t('settings.appearance.standardCardsDescription') || 'Balanced layout with imagery',
    icon: Rows,
  },
  {
    value: 'line',
    label: t('settings.appearance.compactList') || 'Compact list',
    description: t('settings.appearance.compactListDescription') || 'Dense list optimized for scanning',
    icon: List,
  },
  {
    value: 'square',
    label: t('settings.appearance.gridView') || 'Grid view',
    description: t('settings.appearance.gridViewDescription') || 'Visual tiles for inspiration',
    icon: LayoutGrid,
  },
]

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
    description: t('settings.appearance.surfaceGroups.luminous.description') || 'High-key canvases for daylight dashboards and editorial homes.',
    palettes: ['snow', 'ivory', 'cream', 'daylight', 'geometrydash', 'glacier', 'zenith', 'harbor', 'lumen', 'pearl', 'cloud', 'moonlight', 'luxury', 'tropical', 'marble', 'granite', 'quartz', 'crystal', 'diamond', 'opal', 'starlight', 'firelight', 'candlelight'],
  },
  {
    id: 'earthy',
    label: t('settings.appearance.surfaceGroups.earthy.label') || 'Warm & grounded',
    description: t('settings.appearance.surfaceGroups.earthy.description') || 'Organic neutrals that pair well with writing-led experiences.',
    palettes: ['canyon', 'terracotta', 'csgo', 'ember', 'terraria', 'sunset', 'sand', 'minecraft', 'moss', 'wood', 'oak', 'mahogany', 'cherrywood', 'maple', 'desert', 'valley', 'meadow', 'garden'],
  },
  {
    id: 'expressive',
    label: t('settings.appearance.surfaceGroups.expressive.label') || 'Soft & expressive',
    description: t('settings.appearance.surfaceGroups.expressive.description') || 'Gradient-ready palettes with gentle colour cast for calm products.',
    palettes: ['aurora', 'mist', 'fog', 'smoke', 'nebula', 'twilight', 'cyberpunk', 'solstice', 'neon', 'laser', 'plasma', 'hologram', 'matrix', 'cyber', 'retro', 'vintage'],
  },
  {
    id: 'neutral',
    label: t('settings.appearance.surfaceGroups.neutral.label') || 'Neutral greys',
    description: t('settings.appearance.surfaceGroups.neutral.description') || 'Versatile grey tones for balanced, professional interfaces.',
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

export function AppearanceSettings() {
  const { toast } = useToast()
  const { t } = useTranslation()
  const {
    theme,
    resolvedTheme,
    setTheme,
    accent,
    setAccent,
    secondaryAccent,
    setSecondaryAccent: _setSecondaryAccent,
    tertiaryAccent,
    setTertiaryAccent: _setTertiaryAccent,
    surface,
    setSurface,
    radius,
    setRadius,
    customAccent,
    setCustomAccentColor,
    typography,
    setTypography,
    contrast,
    setContrast,
    density,
    setDensity,
    depth,
    setDepth,
    motion,
    setMotion,
    applyTheme,
  } = useThemeStore((state) => ({
    theme: state.theme,
    resolvedTheme: state.resolvedTheme,
    setTheme: state.setTheme,
    accent: state.accent,
    setAccent: state.setAccent,
    secondaryAccent: state.secondaryAccent,
    setSecondaryAccent: state.setSecondaryAccent,
    tertiaryAccent: state.tertiaryAccent,
    setTertiaryAccent: state.setTertiaryAccent,
    surface: state.surface,
    setSurface: state.setSurface,
    radius: state.radius,
    setRadius: state.setRadius,
    customAccent: state.customAccent,
    setCustomAccentColor: state.setCustomAccentColor,
    typography: state.typography,
    setTypography: state.setTypography,
    contrast: state.contrast,
    setContrast: state.setContrast,
    density: state.density,
    setDensity: state.setDensity,
    depth: state.depth,
    setDepth: state.setDepth,
    motion: state.motion,
    setMotion: state.setMotion,
    applyTheme: state.applyTheme,
  }))
  const { mode: viewMode, setMode: setViewMode } = useViewModeStore()
  
  // Themes Gallery state
  const [isThemesGalleryOpen, setIsThemesGalleryOpen] = useState(false)
  const [isMobileView, setIsMobileView] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  
  useEffect(() => {
    const handleResize = () => setIsMobileView(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const surfaceOptions = useMemo(() => {
    return Object.entries(SURFACE_PRESETS).map(([value, config]) => {
      const tone = config.values[resolvedTheme]
      return {
        value: value as SurfaceStyle,
        label: t(`settings.appearance.surfaces.${value}.name`) || config.label,
        description: t(`settings.appearance.surfaces.${value}.description`) || config.description,
        tone,
      }
    })
  }, [resolvedTheme, t])

  const surfaceOptionsByValue = useMemo(() => {
    return surfaceOptions.reduce((acc, option) => {
      acc[option.value] = option
      return acc
    }, {} as Record<SurfaceStyle, (typeof surfaceOptions)[number]>)
  }, [surfaceOptions])

  const accentOptions = useMemo(() => {
    const base = ACCENT_COLOR_PRESETS.map((preset) => ({
      value: preset.value as AccentColor,
      label: t(`settings.appearance.accents.${preset.value}.name`) || preset.label,
      description: t(`settings.appearance.accents.${preset.value}.description`) || preset.description,
      gradient: `linear-gradient(135deg, hsl(${preset.preview}) 0%, hsl(${preset.values.dark.primary}) 100%)`,
      tone: preset.values[resolvedTheme].primary,
      values: preset.values,
    }))
    const custom = buildCustomAccentOption(customAccent)
    base.push({
      value: custom.value,
      label: t('settings.appearance.custom') || custom.label,
      description: custom.description,
      gradient: `linear-gradient(135deg, hsl(${custom.values.light.primary}) 0%, hsl(${custom.values.dark.primary}) 100%)`,
      tone: custom.values[resolvedTheme].primary,
      values: custom.values,
    })
    return base
  }, [customAccent, resolvedTheme, t])

  const accentOptionsByValue = useMemo(() => {
    return accentOptions.reduce<Record<string, (typeof accentOptions)[number]>>((acc, option) => {
      acc[option.value] = option
      return acc
    }, {})
  }, [accentOptions])

  const activeAccent = accentOptions.find((option) => option.value === accent)
  const activeSurface = surfaceOptions.find((option) => option.value === surface)
  const typographyLabel = t(`settings.appearance.typographyScales.${typography}.label`) || (TYPOGRAPHY_SCALES[typography]?.label ?? 'Default')

  const typographyOptions = useMemo(
    () => [
      {
        value: 'default' as TypographyScale,
        label: t('settings.appearance.typographyScales.default.label') || TYPOGRAPHY_SCALES.default.label,
        description: t('settings.appearance.typographyScales.default.description') || TYPOGRAPHY_SCALES.default.description,
        icon: Rows,
      },
      {
        value: 'comfortable' as TypographyScale,
        label: t('settings.appearance.typographyScales.comfortable.label') || TYPOGRAPHY_SCALES.comfortable.label,
        description: t('settings.appearance.typographyScales.comfortable.description') || TYPOGRAPHY_SCALES.comfortable.description,
        icon: Monitor,
      },
      {
        value: 'compact' as TypographyScale,
        label: t('settings.appearance.typographyScales.compact.label') || TYPOGRAPHY_SCALES.compact.label,
        description: t('settings.appearance.typographyScales.compact.description') || TYPOGRAPHY_SCALES.compact.description,
        icon: Smartphone,
      },
    ],
    [t]
  )

  const contrastOptions = useMemo(
    () => [
      {
        value: 'standard' as ContrastMode,
        label: t('settings.appearance.contrast.standard'),
        description: t('settings.appearance.contrast.standardDescription'),
        icon: Eye,
      },
      {
        value: 'bold' as ContrastMode,
        label: t('settings.appearance.contrast.bold'),
        description: t('settings.appearance.contrast.boldDescription'),
        icon: AlertTriangle,
      },
    ],
    [t]
  )

  const motionOptions = useMemo(
    () => [
      {
        value: 'default' as MotionPreference,
        label: t('settings.appearance.motion.animated'),
        description: t('settings.appearance.motion.animatedDescription'),
        icon: RefreshCw,
      },
      {
        value: 'reduced' as MotionPreference,
        label: t('settings.appearance.motion.reduced'),
        description: t('settings.appearance.motion.reducedDescription'),
        icon: EyeOff,
      },
    ],
    [t]
  )

  const depthOptions = useMemo(
    () => [
      {
        value: 'flat' as DepthStyle,
        label: t('settings.appearance.depthOptions.flat'),
        description: t('settings.appearance.depthOptions.flatDescription'),
        icon: Shield,
      },
      {
        value: 'soft' as DepthStyle,
        label: t('settings.appearance.depthOptions.soft'),
        description: t('settings.appearance.depthOptions.softDescription'),
        icon: ShieldCheck,
      },
      {
        value: 'elevated' as DepthStyle,
        label: t('settings.appearance.depthOptions.elevated'),
        description: t('settings.appearance.depthOptions.elevatedDescription'),
        icon: Crown,
      },
    ],
    [t]
  )

  const [themeName, setThemeName] = useState('')
  const [importValue, setImportValue] = useState('')
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [isAccentDropdownOpen, setIsAccentDropdownOpen] = useState(false)
  const [isSurfaceDropdownOpen, setIsSurfaceDropdownOpen] = useState(false)
  const [themeDescriptionDialog, setThemeDescriptionDialog] = useState<{ open: boolean; theme: { name: string; description: string } | null }>({ open: false, theme: null })
  const accentDropdownRef = useRef<HTMLDivElement>(null)
  const surfaceDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accentDropdownRef.current && !accentDropdownRef.current.contains(event.target as Node)) {
        setIsAccentDropdownOpen(false)
      }
      if (surfaceDropdownRef.current && !surfaceDropdownRef.current.contains(event.target as Node)) {
        setIsSurfaceDropdownOpen(false)
      }
    }

    if (isAccentDropdownOpen || isSurfaceDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isAccentDropdownOpen, isSurfaceDropdownOpen])

  // Collapsed groups state
  const [_collapsedGroups, _setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem('aetheris-theme-groups-collapsed')
      return stored ? JSON.parse(stored) : {}
    } catch {
      return {}
    }
  })

  // const _toggleGroup = (groupKey: string) => { // Unused, but may be needed in future
  //   const newState = { ..._collapsedGroups, [groupKey]: !_collapsedGroups[groupKey] }
  //   _setCollapsedGroups(newState)
  //   localStorage.setItem('aetheris-theme-groups-collapsed', JSON.stringify(newState))
  // }

  // Theme search and expanded groups state
  const [themeSearchQuery, setThemeSearchQuery] = useState('')
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    basic: false,
    games: false,
    extraordinary: false,
    nature: false,
    corporate: false,
    retro: false,
  })

  // Theme filters state
  const [themeFilters, setThemeFilters] = useState<{
    typography: TypographyScale | null
    contrast: ContrastMode | null
    depth: DepthStyle | null
    motion: MotionPreference | null
    radius: number | null
    group: string | null
  }>({
    typography: null,
    contrast: null,
    depth: null,
    motion: null,
    radius: null,
    group: null,
  })
  const [radiusInput, setRadiusInput] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const handleShowDescription = (e: React.MouseEvent | undefined, theme: { name: string; description: string }) => {
    if (e) {
      e.stopPropagation()
      e.preventDefault()
    }
    setThemeDescriptionDialog({ open: true, theme })
  }

  // Official themes grouped
  const officialThemesGroups = useMemo(
    () => ({
      basic: [
        {
          id: 'abstract-art',
        name: t('settings.appearance.themes.abstractArt.name'),
        description: t('settings.appearance.themes.abstractArt.description'),
        accent: 'royal' as AccentColor,
        secondaryAccent: 'periwinkle' as AccentColor,
        surface: 'abstract-art' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'alien',
          name: t('settings.appearance.themes.alien.name'),
          description: t('settings.appearance.themes.alien.description'),
          accent: 'emerald' as AccentColor,
          secondaryAccent: 'cyan' as AccentColor,
          surface: 'void' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'amethyst-mystic',
        name: t('settings.appearance.themes.amethystMystic.name'),
        description: t('settings.appearance.themes.amethystMystic.description'),
        accent: 'amethyst' as AccentColor,
        surface: 'twilight' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'among-us',
        name: t('settings.appearance.themes.amongUs.name'),
          description: t('settings.appearance.themes.amongUs.description'),
        accent: 'crimson' as AccentColor,
        secondaryAccent: 'aqua' as AccentColor,
        tertiaryAccent: 'lime' as AccentColor,
          surface: 'daylight' as SurfaceStyle,
          radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
          density: 1.05,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
        official: true,
        },
      {
          id: 'animal-crossing',
          name: t('settings.appearance.themes.animalCrossing.name'),
          description: t('settings.appearance.themes.animalCrossing.description'),
          accent: 'emerald' as AccentColor,
          secondaryAccent: 'sky' as AccentColor,
          surface: 'daylight' as SurfaceStyle,
          radius: 1.25,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'apex-legends',
          name: t('settings.appearance.themes.apexLegends.name'),
          description: t('settings.appearance.themes.apexLegends.description'),
          accent: 'orange' as AccentColor,
          secondaryAccent: 'red' as AccentColor,
          surface: 'noir' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'aqua-fresh',
        name: t('settings.appearance.themes.aquaFresh.name'),
        description: t('settings.appearance.themes.aquaFresh.description'),
        accent: 'aqua' as AccentColor,
        secondaryAccent: 'cyan' as AccentColor,
        surface: 'tropical' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'arasaka',
          name: t('settings.appearance.themes.arasaka.name'),
          description: t('settings.appearance.themes.arasaka.description'),
          accent: 'wine' as AccentColor,
          secondaryAccent: 'maroon' as AccentColor,
          tertiaryAccent: 'crimson' as AccentColor,
          surface: 'abyss' as SurfaceStyle,
          radius: 0.5,
          typography: 'compact' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 0.95,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
          id: 'autumn-warmth',
          name: t('settings.appearance.themes.autumnWarmth.name'),
          description: t('settings.appearance.themes.autumnWarmth.description'),
          accent: 'vermillion' as AccentColor,
          secondaryAccent: 'rust' as AccentColor,
          tertiaryAccent: 'copper' as AccentColor,
          surface: 'valley' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'backrooms',
          name: t('settings.appearance.themes.backrooms.name'),
          description: t('settings.appearance.themes.backrooms.description'),
          accent: 'vanilla' as AccentColor,
          secondaryAccent: 'beige' as AccentColor,
          tertiaryAccent: 'tan' as AccentColor,
          surface: 'ivory' as SurfaceStyle,
          radius: 0.25,
          typography: 'compact' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1.05,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
          id: 'balatro',
          name: t('settings.appearance.themes.balatro.name'),
          description: t('settings.appearance.themes.balatro.description'),
          accent: 'butter' as AccentColor,
          secondaryAccent: 'canary' as AccentColor,
          tertiaryAccent: 'honey' as AccentColor,
          surface: 'noir' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1.05,
          depth: 'elevated' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'banana',
          name: t('settings.appearance.themes.banana.name'),
          description: t('settings.appearance.themes.banana.description'),
          accent: 'lemon' as AccentColor,
          secondaryAccent: 'canary' as AccentColor,
          tertiaryAccent: 'butter' as AccentColor,
          surface: 'meadow' as SurfaceStyle,
          radius: 1.5,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1.1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'beige-minimal',
        name: t('settings.appearance.themes.beigeMinimal.name'),
        description: t('settings.appearance.themes.beigeMinimal.description'),
        accent: 'beige' as AccentColor,
        surface: 'cream' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'bioshock',
          name: t('settings.appearance.themes.bioshock.name'),
          description: t('settings.appearance.themes.bioshock.description'),
          accent: 'honey' as AccentColor,
          secondaryAccent: 'butter' as AccentColor,
          tertiaryAccent: 'champagne' as AccentColor,
          surface: 'vintage' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1.05,
          depth: 'elevated' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'block-strike',
          name: t('settings.appearance.themes.blockStrike.name'),
          description: t('settings.appearance.themes.blockStrike.description'),
          accent: 'orange' as AccentColor,
          secondaryAccent: 'red' as AccentColor,
          surface: 'minecraft' as SurfaceStyle,
          radius: 0.25,
          typography: 'default' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'flat' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'bloodborne',
          name: t('settings.appearance.themes.bloodborne.name'),
          description: t('settings.appearance.themes.bloodborne.description'),
          accent: 'burgundy' as AccentColor,
          secondaryAccent: 'crimson' as AccentColor,
          surface: 'noir' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'borderlands',
          name: t('settings.appearance.themes.borderlands.name'),
          description: t('settings.appearance.themes.borderlands.description'),
          accent: 'tangerine' as AccentColor,
          secondaryAccent: 'vermillion' as AccentColor,
          tertiaryAccent: 'rust' as AccentColor,
          surface: 'desert' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'elevated' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'bronze-vintage',
        name: t('settings.appearance.themes.bronzeVintage.name'),
        description: t('settings.appearance.themes.bronzeVintage.description'),
        accent: 'bronze' as AccentColor,
        surface: 'stone' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'burgundy-wine',
        name: t('settings.appearance.themes.burgundyWine.name'),
        description: t('settings.appearance.themes.burgundyWine.description'),
        accent: 'burgundy' as AccentColor,
        surface: 'noir' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'butter-sunshine',
        name: t('settings.appearance.themes.butterSunshine.name'),
        description: t('settings.appearance.themes.butterSunshine.description'),
        accent: 'butter' as AccentColor,
        surface: 'zenith' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'call-of-duty',
          name: t('settings.appearance.themes.callOfDuty.name'),
          description: t('settings.appearance.themes.callOfDuty.description'),
          accent: 'orange' as AccentColor,
          secondaryAccent: 'graphite' as AccentColor,
          surface: 'charcoal' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'canary-bright',
        name: t('settings.appearance.themes.canaryBright.name'),
        description: t('settings.appearance.themes.canaryBright.description'),
        accent: 'canary' as AccentColor,
        surface: 'daylight' as SurfaceStyle,
        radius: 1,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'celeste',
        name: t('settings.appearance.themes.celeste.name'),
        description: t('settings.appearance.themes.celeste.description'),
        accent: 'pink' as AccentColor,
        secondaryAccent: 'purple' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'cerulean-sky',
        name: t('settings.appearance.themes.ceruleanSky.name'),
        description: t('settings.appearance.themes.ceruleanSky.description'),
        accent: 'cerulean' as AccentColor,
        surface: 'harbor' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'champagne-celebration',
        name: t('settings.appearance.themes.champagneCelebration.name'),
        description: t('settings.appearance.themes.champagneCelebration.description'),
        accent: 'champagne' as AccentColor,
        surface: 'luxury' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'chartreuse-energy',
        name: t('settings.appearance.themes.chartreuseEnergy.name'),
        description: t('settings.appearance.themes.chartreuseEnergy.description'),
        accent: 'chartreuse' as AccentColor,
        surface: 'moss' as SurfaceStyle,
        radius: 1,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'cherry-blossom',
        name: t('settings.appearance.themes.cherryBlossom.name'),
        description: t('settings.appearance.themes.cherryBlossom.description'),
        accent: 'cherry' as AccentColor,
        secondaryAccent: 'pink' as AccentColor,
        surface: 'lumen' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'china',
          name: t('settings.appearance.themes.china.name'),
          description: t('settings.appearance.themes.china.description'),
          accent: 'wine' as AccentColor,
          secondaryAccent: 'honey' as AccentColor,
          tertiaryAccent: 'champagne' as AccentColor,
          surface: 'midnight' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1.05,
          depth: 'elevated' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'clash-royale',
          name: t('settings.appearance.themes.clashRoyale.name'),
          description: t('settings.appearance.themes.clashRoyale.description'),
          accent: 'magenta' as AccentColor,
          secondaryAccent: 'gold' as AccentColor,
          surface: 'twilight' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'coca-cola',
        name: t('settings.appearance.themes.cocaCola.name'),
        description: t('settings.appearance.themes.cocaCola.description'),
        accent: 'red' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.75,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'copper-industrial',
        name: t('settings.appearance.themes.copperIndustrial.name'),
        description: t('settings.appearance.themes.copperIndustrial.description'),
        accent: 'copper' as AccentColor,
        surface: 'wood' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'coral-peach',
        name: t('settings.appearance.themes.coralPeach.name'),
        description: t('settings.appearance.themes.coralPeach.description'),
        accent: 'coral' as AccentColor,
        secondaryAccent: 'peach' as AccentColor,
        surface: 'sunset' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'coral-reef',
        name: t('settings.appearance.themes.coralReef.name'),
        description: t('settings.appearance.themes.coralReef.description'),
        accent: 'coral' as AccentColor,
        surface: 'sunset' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'cosmic-dark',
          name: t('settings.appearance.themes.cosmicDark.name'),
          description: t('settings.appearance.themes.cosmicDark.description'),
        accent: 'amethyst' as AccentColor,
          secondaryAccent: 'wisteria' as AccentColor,
          tertiaryAccent: 'lilac' as AccentColor,
        surface: 'starlight' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.1,
          depth: 'elevated' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'crimson-amber',
        name: t('settings.appearance.themes.crimsonAmber.name'),
        description: t('settings.appearance.themes.crimsonAmber.description'),
        accent: 'crimson' as AccentColor,
        secondaryAccent: 'amber' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    ],
    games: [
      {
        id: 'csgo',
        name: t('settings.appearance.themes.csgo.name'),
        description: t('settings.appearance.themes.csgo.description'),
        accent: 'tangerine' as AccentColor,
        secondaryAccent: 'vermillion' as AccentColor,
        surface: 'csgo' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
        },
      {
          id: 'cuphead',
          name: t('settings.appearance.themes.cuphead.name'),
          description: t('settings.appearance.themes.cuphead.description'),
          accent: 'red' as AccentColor,
          secondaryAccent: 'yellow' as AccentColor,
          surface: 'cream' as SurfaceStyle,
          radius: 0,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
          id: 'dark-souls',
          name: t('settings.appearance.themes.darkSouls.name'),
          description: t('settings.appearance.themes.darkSouls.description'),
          accent: 'crimson' as AccentColor,
          surface: 'void' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'dead-space',
          name: t('settings.appearance.themes.deadSpace.name'),
          description: t('settings.appearance.themes.deadSpace.description'),
          accent: 'crimson' as AccentColor,
          surface: 'pitch' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'flat' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'deep-purple',
          name: t('settings.appearance.themes.deepPurple.name'),
          description: t('settings.appearance.themes.deepPurple.description'),
          accent: 'violet' as AccentColor,
          secondaryAccent: 'plum' as AccentColor,
          surface: 'midnight' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'default-theme',
          name: t('settings.appearance.themes.defaultTheme.name'),
          description: t('settings.appearance.themes.defaultTheme.description'),
        accent: 'pure' as AccentColor,
        surface: 'default' as SurfaceStyle,
        radius: 15 / 16, // 15px
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'destiny',
          name: t('settings.appearance.themes.destiny.name'),
          description: t('settings.appearance.themes.destiny.description'),
          accent: 'purple' as AccentColor,
          surface: 'cosmos' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'doom-eternal',
          name: t('settings.appearance.themes.doomEternal.name'),
          description: t('settings.appearance.themes.doomEternal.description'),
          accent: 'crimson' as AccentColor,
          secondaryAccent: 'wine' as AccentColor,
          tertiaryAccent: 'maroon' as AccentColor,
          surface: 'abyss' as SurfaceStyle,
          radius: 0.5,
          typography: 'compact' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 0.95,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
          id: 'dota',
        name: t('settings.appearance.themes.dota.name'),
        description: t('settings.appearance.themes.dota.description'),
        accent: 'sapphire' as AccentColor,
        secondaryAccent: 'crimson' as AccentColor,
        tertiaryAccent: 'royal' as AccentColor,
        surface: 'dota' as SurfaceStyle,
        radius: 1,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
        },
      {
          id: 'elden-ring',
          name: t('settings.appearance.themes.eldenRing.name'),
          description: t('settings.appearance.themes.eldenRing.description'),
          accent: 'gold' as AccentColor,
          secondaryAccent: 'amber' as AccentColor,
          surface: 'ember' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'fallout',
          name: t('settings.appearance.themes.fallout.name'),
          description: t('settings.appearance.themes.fallout.description'),
          accent: 'lime' as AccentColor,
          surface: 'storm' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'forest-green',
          name: t('settings.appearance.themes.forestGreen.name'),
          description: t('settings.appearance.themes.forestGreen.description'),
        accent: 'jade' as AccentColor,
          secondaryAccent: 'moss-green' as AccentColor,
          tertiaryAccent: 'chartreuse' as AccentColor,
        surface: 'jungle' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'fortnite',
        name: t('settings.appearance.themes.fortnite.name'),
        description: t('settings.appearance.themes.fortnite.description'),
        accent: 'neon-pink' as AccentColor,
        secondaryAccent: 'neon-cyan' as AccentColor,
        tertiaryAccent: 'periwinkle' as AccentColor,
        surface: 'laser' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
        },
      {
          id: 'geometry-dash',
        name: t('settings.appearance.themes.geometryDash.name'),
        description: t('settings.appearance.themes.geometryDash.description'),
        accent: 'neon-green' as AccentColor,
        secondaryAccent: 'neon-cyan' as AccentColor,
        tertiaryAccent: 'chartreuse' as AccentColor,
        surface: 'geometrydash' as SurfaceStyle,
        radius: 0,
        typography: 'compact' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
        },
      {
        id: 'graphite-minimal',
        name: t('settings.appearance.themes.graphiteMinimal.name'),
        description: t('settings.appearance.themes.graphiteMinimal.description'),
        accent: 'graphite' as AccentColor,
        surface: 'charcoal' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'half-life',
          name: t('settings.appearance.themes.halfLife.name'),
          description: t('settings.appearance.themes.halfLife.description'),
          accent: 'orange' as AccentColor,
          surface: 'charcoal' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'hollow-knight',
          name: t('settings.appearance.themes.hollowKnight.name'),
          description: t('settings.appearance.themes.hollowKnight.description'),
          accent: 'violet' as AccentColor,
          secondaryAccent: 'cyan' as AccentColor,
          surface: 'void' as SurfaceStyle,
          radius: 0.75,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'honey-gold',
        name: t('settings.appearance.themes.honeyGold.name'),
        description: t('settings.appearance.themes.honeyGold.description'),
        accent: 'honey' as AccentColor,
        surface: 'sunset' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'iron-strong',
        name: t('settings.appearance.themes.ironStrong.name'),
        description: t('settings.appearance.themes.ironStrong.description'),
        accent: 'iron' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'jade-luxury',
        name: t('settings.appearance.themes.jadeLuxury.name'),
        description: t('settings.appearance.themes.jadeLuxury.description'),
        accent: 'jade' as AccentColor,
        surface: 'luxury' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'khaki-outdoor',
        name: t('settings.appearance.themes.khakiOutdoor.name'),
        description: t('settings.appearance.themes.khakiOutdoor.description'),
        accent: 'khaki' as AccentColor,
        surface: 'moss' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'lavender-dreams',
        name: t('settings.appearance.themes.lavenderDreams.name'),
        description: t('settings.appearance.themes.lavenderDreams.description'),
        accent: 'lavender' as AccentColor,
        surface: 'mist' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'lavender-plum',
        name: t('settings.appearance.themes.lavenderPlum.name'),
        description: t('settings.appearance.themes.lavenderPlum.description'),
        accent: 'lavender' as AccentColor,
        secondaryAccent: 'plum' as AccentColor,
        surface: 'mist' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'league-of-legends',
          name: t('settings.appearance.themes.leagueOfLegends.name'),
          description: t('settings.appearance.themes.leagueOfLegends.description'),
          accent: 'blue' as AccentColor,
          secondaryAccent: 'gold' as AccentColor,
          surface: 'noir' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'left-4-dead',
          name: t('settings.appearance.themes.left4Dead.name'),
          description: t('settings.appearance.themes.left4Dead.description'),
          accent: 'crimson' as AccentColor,
          secondaryAccent: 'orange' as AccentColor,
          surface: 'void' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'mass-effect',
          name: t('settings.appearance.themes.massEffect.name'),
          description: t('settings.appearance.themes.massEffect.description'),
          accent: 'royal' as AccentColor,
          secondaryAccent: 'periwinkle' as AccentColor,
          tertiaryAccent: 'amethyst' as AccentColor,
          surface: 'starlight' as SurfaceStyle,
          radius: 1,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1.05,
          depth: 'elevated' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'metro-exodus',
          name: t('settings.appearance.themes.metroExodus.name'),
          description: t('settings.appearance.themes.metroExodus.description'),
          accent: 'crimson' as AccentColor,
          secondaryAccent: 'orange' as AccentColor,
          surface: 'void' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'metro-last-light',
          name: t('settings.appearance.themes.metroLastLight.name'),
          description: t('settings.appearance.themes.metroLastLight.description'),
          accent: 'vermillion' as AccentColor,
          secondaryAccent: 'rust' as AccentColor,
          surface: 'eclipse' as SurfaceStyle,
          radius: 0.5,
          typography: 'compact' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 0.95,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
          id: 'minecraft',
        name: t('settings.appearance.themes.minecraft.name'),
        description: t('settings.appearance.themes.minecraft.description'),
        accent: 'forest' as AccentColor,
        secondaryAccent: 'emerald' as AccentColor, // Трава
        tertiaryAccent: 'brown' as AccentColor, // Земля
        surface: 'minecraft' as SurfaceStyle,
        radius: 0.25,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'minecraft-classic',
          name: t('settings.appearance.themes.minecraftClassic.name'),
          description: t('settings.appearance.themes.minecraftClassic.description'),
          accent: 'emerald' as AccentColor,
          secondaryAccent: 'brown' as AccentColor,
          surface: 'minecraft' as SurfaceStyle,
          radius: 0,
          typography: 'default' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
          id: 'overwatch',
        name: t('settings.appearance.themes.overwatch.name'),
        description: t('settings.appearance.themes.overwatch.description'),
        accent: 'cerulean' as AccentColor,
        secondaryAccent: 'tangerine' as AccentColor,
        tertiaryAccent: 'aqua' as AccentColor,
        surface: 'nightfall' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
        },
      {
          id: 'overwatch-2',
          name: t('settings.appearance.themes.overwatch2.name'),
          description: t('settings.appearance.themes.overwatch2.description'),
          accent: 'azure' as AccentColor,
          secondaryAccent: 'orange' as AccentColor,
          surface: 'nightfall' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'portal',
          name: t('settings.appearance.themes.portal.name'),
          description: t('settings.appearance.themes.portal.description'),
          accent: 'orange' as AccentColor,
          secondaryAccent: 'cyan' as AccentColor,
          surface: 'snow' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'rainbow-six',
          name: t('settings.appearance.themes.rainbowSix.name'),
          description: t('settings.appearance.themes.rainbowSix.description'),
          accent: 'blue' as AccentColor,
          secondaryAccent: 'amber' as AccentColor,
          surface: 'slate' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'rust-natural',
        name: t('settings.appearance.themes.rustNatural.name'),
        description: t('settings.appearance.themes.rustNatural.description'),
        accent: 'rust' as AccentColor,
        surface: 'canyon' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'stardew-valley',
          name: t('settings.appearance.themes.stardewValley.name'),
          description: t('settings.appearance.themes.stardewValley.description'),
          accent: 'emerald' as AccentColor,
          secondaryAccent: 'brown' as AccentColor,
          surface: 'moss' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'terraria',
        name: t('settings.appearance.themes.terraria.name'),
        description: t('settings.appearance.themes.terraria.description'),
        accent: 'copper' as AccentColor,
        secondaryAccent: 'honey' as AccentColor,
        tertiaryAccent: 'rust' as AccentColor,
        surface: 'terraria' as SurfaceStyle,
        radius: 0.75,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.05,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
        }
    
    
    ],
    extraordinary: [
      {
        id: 'luxury-gold',
        name: t('settings.appearance.themes.luxuryGold.name'),
        description: t('settings.appearance.themes.luxuryGold.description'),
        accent: 'gold' as AccentColor,
        surface: 'luxury' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'mauve-elegance',
        name: t('settings.appearance.themes.mauveElegance.name'),
        description: t('settings.appearance.themes.mauveElegance.description'),
        accent: 'mauve' as AccentColor,
        secondaryAccent: 'pink' as AccentColor,
        surface: 'solstice' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'mirrors-edge',
          name: t('settings.appearance.themes.mirrorsEdge.name'),
          description: t('settings.appearance.themes.mirrorsEdge.description'),
          accent: 'red' as AccentColor,
          surface: 'snow' as SurfaceStyle,
          radius: 0,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'flat' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'olive-nature',
        name: t('settings.appearance.themes.oliveNature.name'),
        description: t('settings.appearance.themes.oliveNature.description'),
        accent: 'olive' as AccentColor,
        surface: 'terracotta' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'orchid-elegance',
        name: t('settings.appearance.themes.orchidElegance.name'),
        description: t('settings.appearance.themes.orchidElegance.description'),
        accent: 'wisteria' as AccentColor,
        secondaryAccent: 'lilac' as AccentColor,
        tertiaryAccent: 'mauve' as AccentColor,
        surface: 'velvet' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'orchid-violet',
        name: t('settings.appearance.themes.orchidViolet.name'),
        description: t('settings.appearance.themes.orchidViolet.description'),
        accent: 'orchid' as AccentColor,
        secondaryAccent: 'violet' as AccentColor,
        surface: 'aurora' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'ori',
          name: t('settings.appearance.themes.ori.name'),
          description: t('settings.appearance.themes.ori.description'),
          accent: 'emerald' as AccentColor,
          secondaryAccent: 'cyan' as AccentColor,
          surface: 'moss' as SurfaceStyle,
          radius: 1.25,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'peach-blossom',
        name: t('settings.appearance.themes.peachBlossom.name'),
        description: t('settings.appearance.themes.peachBlossom.description'),
        accent: 'peach' as AccentColor,
        surface: 'cream' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'periwinkle-dream',
        name: t('settings.appearance.themes.periwinkleDream.name'),
        description: t('settings.appearance.themes.periwinkleDream.description'),
        accent: 'periwinkle' as AccentColor,
        surface: 'nebula' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'pokemon',
        name: t('settings.appearance.themes.pokemon.name'),
        description: t('settings.appearance.themes.pokemon.description'),
        accent: 'canary' as AccentColor,
        secondaryAccent: 'sapphire' as AccentColor,
        tertiaryAccent: 'lemon' as AccentColor,
        surface: 'meadow' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'predator',
          name: t('settings.appearance.themes.predator.name'),
          description: t('settings.appearance.themes.predator.description'),
          accent: 'red' as AccentColor,
          secondaryAccent: 'emerald' as AccentColor,
          surface: 'moss' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'rose-garden',
        name: t('settings.appearance.themes.roseGarden.name'),
        description: t('settings.appearance.themes.roseGarden.description'),
        accent: 'rose' as AccentColor,
        surface: 'pearl' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'rose-gold',
        name: t('settings.appearance.themes.roseGold.name'),
        description: t('settings.appearance.themes.roseGold.description'),
        accent: 'rose' as AccentColor,
        secondaryAccent: 'gold' as AccentColor,
        surface: 'pearl' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'royal-elegance',
        name: t('settings.appearance.themes.royalElegance.name'),
        description: t('settings.appearance.themes.royalElegance.description'),
        accent: 'royal' as AccentColor,
        surface: 'luxury' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'ruby-dawn',
        name: t('settings.appearance.themes.rubyDawn.name'),
        description: t('settings.appearance.themes.rubyDawn.description'),
        accent: 'ruby' as AccentColor,
        surface: 'luxury' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'saffron-gold',
        name: t('settings.appearance.themes.saffronGold.name'),
        description: t('settings.appearance.themes.saffronGold.description'),
        accent: 'honey' as AccentColor,
        secondaryAccent: 'butter' as AccentColor,
        tertiaryAccent: 'canary' as AccentColor,
        surface: 'candlelight' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'sage-wisdom',
        name: t('settings.appearance.themes.sageWisdom.name'),
        description: t('settings.appearance.themes.sageWisdom.description'),
        accent: 'sage' as AccentColor,
        surface: 'moss' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'scarlet-fire',
        name: t('settings.appearance.themes.scarletFire.name'),
        description: t('settings.appearance.themes.scarletFire.description'),
        accent: 'scarlet' as AccentColor,
        surface: 'ember' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'scp',
          name: t('settings.appearance.themes.scp.name'),
          description: t('settings.appearance.themes.scp.description'),
          accent: 'crimson' as AccentColor,
          secondaryAccent: 'wine' as AccentColor,
          tertiaryAccent: 'maroon' as AccentColor,
          surface: 'abyss' as SurfaceStyle,
          radius: 0.5,
          typography: 'compact' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 0.95,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
        id: 'seafoam-emerald',
        name: t('settings.appearance.themes.seafoamEmerald.name'),
        description: t('settings.appearance.themes.seafoamEmerald.description'),
        accent: 'seafoam' as AccentColor,
        secondaryAccent: 'emerald' as AccentColor,
        surface: 'zenith' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'seafoam-serene',
        name: t('settings.appearance.themes.seafoamSerene.name'),
        description: t('settings.appearance.themes.seafoamSerene.description'),
        accent: 'aqua' as AccentColor,
        secondaryAccent: 'turquoise' as AccentColor,
        surface: 'river' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.05,
        depth: 'soft' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
          id: 'sekiro',
          name: t('settings.appearance.themes.sekiro.name'),
          description: t('settings.appearance.themes.sekiro.description'),
          accent: 'red' as AccentColor,
          secondaryAccent: 'gold' as AccentColor,
          surface: 'obsidian' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'sky-open',
        name: t('settings.appearance.themes.skyOpen.name'),
        description: t('settings.appearance.themes.skyOpen.description'),
        accent: 'sky' as AccentColor,
        surface: 'cloud' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'snow-white',
          name: t('settings.appearance.themes.snowWhite.name'),
          description: t('settings.appearance.themes.snowWhite.description'),
          accent: 'mono' as AccentColor,
          surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
          depth: 'flat' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'star-wars',
        name: t('settings.appearance.themes.starWars.name'),
        description: t('settings.appearance.themes.starWars.description'),
        accent: 'blue' as AccentColor,
        secondaryAccent: 'red' as AccentColor,
        surface: 'cosmos' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'starbucks',
        name: t('settings.appearance.themes.starbucks.name'),
        description: t('settings.appearance.themes.starbucks.description'),
        accent: 'emerald' as AccentColor,
        surface: 'cream' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'tan-comfort',
        name: t('settings.appearance.themes.tanComfort.name'),
        description: t('settings.appearance.themes.tanComfort.description'),
        accent: 'tan' as AccentColor,
        surface: 'sand' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'team-fortress',
          name: t('settings.appearance.themes.teamFortress.name'),
          description: t('settings.appearance.themes.teamFortress.description'),
          accent: 'red' as AccentColor,
          secondaryAccent: 'blue' as AccentColor,
          surface: 'snow' as SurfaceStyle,
          radius: 0.5,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'titanfall',
          name: t('settings.appearance.themes.titanfall.name'),
          description: t('settings.appearance.themes.titanfall.description'),
          accent: 'orange' as AccentColor,
          secondaryAccent: 'blue' as AccentColor,
          surface: 'void' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'truffle',
          name: t('settings.appearance.themes.truffle.name'),
          description: t('settings.appearance.themes.truffle.description'),
          accent: 'brown' as AccentColor,
          secondaryAccent: 'amber' as AccentColor,
          surface: 'sand' as SurfaceStyle,
          radius: 1,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'turquoise-azure',
        name: t('settings.appearance.themes.turquoiseAzure.name'),
        description: t('settings.appearance.themes.turquoiseAzure.description'),
        accent: 'turquoise' as AccentColor,
        secondaryAccent: 'azure' as AccentColor,
        surface: 'harbor' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'turquoise-waves',
        name: t('settings.appearance.themes.turquoiseWaves.name'),
        description: t('settings.appearance.themes.turquoiseWaves.description'),
        accent: 'turquoise' as AccentColor,
        surface: 'harbor' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'undertale',
          name: t('settings.appearance.themes.undertale.name'),
          description: t('settings.appearance.themes.undertale.description'),
          accent: 'yellow' as AccentColor,
          secondaryAccent: 'blue' as AccentColor,
          surface: 'snow' as SurfaceStyle,
          radius: 0,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
          id: 'ussr',
          name: t('settings.appearance.themes.ussr.name'),
          description: t('settings.appearance.themes.ussr.description'),
          accent: 'crimson' as AccentColor,
          secondaryAccent: 'honey' as AccentColor,
          tertiaryAccent: 'butter' as AccentColor,
          surface: 'charcoal' as SurfaceStyle,
          radius: 0.75,
          typography: 'comfortable' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1.05,
          depth: 'elevated' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'vanilla-sweet',
        name: t('settings.appearance.themes.vanillaSweet.name'),
        description: t('settings.appearance.themes.vanillaSweet.description'),
        accent: 'vanilla' as AccentColor,
        surface: 'ivory' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'visa',
        name: t('settings.appearance.themes.visa.name'),
        description: t('settings.appearance.themes.visa.description'),
        accent: 'blue' as AccentColor,
        secondaryAccent: 'gold' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
          id: 'war-thunder',
          name: t('settings.appearance.themes.warThunder.name'),
          description: t('settings.appearance.themes.warThunder.description'),
          accent: 'blue' as AccentColor,
          secondaryAccent: 'cobalt' as AccentColor,
          surface: 'slate' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
          id: 'warhammer',
          name: t('settings.appearance.themes.warhammer.name'),
          description: t('settings.appearance.themes.warhammer.description'),
          accent: 'red' as AccentColor,
          secondaryAccent: 'gold' as AccentColor,
          surface: 'obsidian' as SurfaceStyle,
          radius: 0.75,
          typography: 'default' as TypographyScale,
          contrast: 'bold' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        }
    
    
    ],
        nature: [
      {
        id: 'forest-dawn',
        name: t('settings.appearance.themes.forestDawn.name'),
        description: t('settings.appearance.themes.forestDawn.description'),
        accent: 'jade' as AccentColor,
        secondaryAccent: 'moss-green' as AccentColor,
        tertiaryAccent: 'chartreuse' as AccentColor,
        surface: 'jungle' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'ocean-depths',
        name: t('settings.appearance.themes.oceanDepths.name'),
        description: t('settings.appearance.themes.oceanDepths.description'),
        accent: 'sapphire' as AccentColor,
        secondaryAccent: 'cerulean' as AccentColor,
        tertiaryAccent: 'aqua' as AccentColor,
        surface: 'lake' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'sunset-beach',
        name: t('settings.appearance.themes.sunsetBeach.name'),
        description: t('settings.appearance.themes.sunsetBeach.description'),
        accent: 'tangerine' as AccentColor,
        secondaryAccent: 'apricot' as AccentColor,
        tertiaryAccent: 'honey' as AccentColor,
        surface: 'beach' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'mountain-peak',
        name: t('settings.appearance.themes.mountainPeak.name'),
        description: t('settings.appearance.themes.mountainPeak.description'),
        accent: 'cerulean' as AccentColor,
        secondaryAccent: 'aqua' as AccentColor,
        tertiaryAccent: 'periwinkle' as AccentColor,
        surface: 'mountain' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'autumn-leaves',
        name: t('settings.appearance.themes.autumnLeaves.name'),
        description: t('settings.appearance.themes.autumnLeaves.description'),
        accent: 'vermillion' as AccentColor,
        secondaryAccent: 'rust' as AccentColor,
        tertiaryAccent: 'copper' as AccentColor,
        surface: 'valley' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'spring-bloom',
        name: t('settings.appearance.themes.springBloom.name'),
        description: t('settings.appearance.themes.springBloom.description'),
        accent: 'emerald' as AccentColor,
        secondaryAccent: 'pink' as AccentColor,
        surface: 'lumen' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'winter-frost',
        name: t('settings.appearance.themes.winterFrost.name'),
        description: t('settings.appearance.themes.winterFrost.description'),
        accent: 'azure' as AccentColor,
        secondaryAccent: 'silver' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.75,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'tropical-paradise',
        name: t('settings.appearance.themes.tropicalParadise.name'),
        description: t('settings.appearance.themes.tropicalParadise.description'),
        accent: 'turquoise' as AccentColor,
        secondaryAccent: 'coral' as AccentColor,
        surface: 'tropical' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'wood-natural',
        name: t('settings.appearance.themes.woodNatural.name'),
        description: t('settings.appearance.themes.woodNatural.description'),
        accent: 'brown' as AccentColor,
        surface: 'wood' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'lemon-fresh',
        name: t('settings.appearance.themes.lemonFresh.name'),
        description: t('settings.appearance.themes.lemonFresh.description'),
        accent: 'lemon' as AccentColor,
        surface: 'lumen' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'lilac-spring',
        name: t('settings.appearance.themes.lilacSpring.name'),
        description: t('settings.appearance.themes.lilacSpring.description'),
        accent: 'lilac' as AccentColor,
        surface: 'lumen' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'lime-cyan',
        name: t('settings.appearance.themes.limeCyan.name'),
        description: t('settings.appearance.themes.limeCyan.description'),
        accent: 'lime' as AccentColor,
        secondaryAccent: 'cyan' as AccentColor,
        surface: 'glacier' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'lime-fresh',
        name: t('settings.appearance.themes.limeFresh.name'),
        description: t('settings.appearance.themes.limeFresh.description'),
        accent: 'lime' as AccentColor,
        surface: 'glacier' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'midnight-blue',
          name: t('settings.appearance.themes.midnightBlue.name'),
          description: t('settings.appearance.themes.midnightBlue.description'),
        accent: 'sapphire' as AccentColor,
        secondaryAccent: 'cerulean' as AccentColor,
        tertiaryAccent: 'periwinkle' as AccentColor,
        surface: 'nightfall' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'mint-breeze',
        name: t('settings.appearance.themes.mintBreeze.name'),
        description: t('settings.appearance.themes.mintBreeze.description'),
        accent: 'mint' as AccentColor,
        surface: 'lumen' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'mint-teal',
        name: t('settings.appearance.themes.mintTeal.name'),
        description: t('settings.appearance.themes.mintTeal.description'),
        accent: 'mint' as AccentColor,
        secondaryAccent: 'teal' as AccentColor,
        surface: 'lumen' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'ocean-breeze',
          name: t('settings.appearance.themes.oceanBreeze.name'),
          description: t('settings.appearance.themes.oceanBreeze.description'),
          accent: 'aqua' as AccentColor,
          secondaryAccent: 'cerulean' as AccentColor,
          tertiaryAccent: 'turquoise' as AccentColor,
          surface: 'lake' as SurfaceStyle,
          radius: 1.25,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1.05,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'ocean-deep',
        name: t('settings.appearance.themes.oceanDeep.name'),
        description: t('settings.appearance.themes.oceanDeep.description'),
        accent: 'ocean' as AccentColor,
        surface: 'abyss' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
            {
        id: 'sage-forest',
        name: t('settings.appearance.themes.sageForest.name'),
        description: t('settings.appearance.themes.sageForest.description'),
        accent: 'sage' as AccentColor,
        secondaryAccent: 'forest' as AccentColor,
        surface: 'moss' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'salmon-sunset',
        name: t('settings.appearance.themes.salmonSunset.name'),
        description: t('settings.appearance.themes.salmonSunset.description'),
        accent: 'salmon' as AccentColor,
        surface: 'canyon' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'sunset-warm',
          name: t('settings.appearance.themes.sunsetWarm.name'),
          description: t('settings.appearance.themes.sunsetWarm.description'),
        accent: 'tangerine' as AccentColor,
          secondaryAccent: 'apricot' as AccentColor,
          tertiaryAccent: 'honey' as AccentColor,
        surface: 'firelight' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'wisteria-calm',
        name: t('settings.appearance.themes.wisteriaCalm.name'),
        description: t('settings.appearance.themes.wisteriaCalm.description'),
        accent: 'wisteria' as AccentColor,
        surface: 'aurora' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    
    ],
    corporate: [
      {
        id: 'ibm',
        name: t('settings.appearance.themes.ibm.name'),
        description: t('settings.appearance.themes.ibm.description'),
        accent: 'sapphire' as AccentColor,
        secondaryAccent: 'cerulean' as AccentColor,
        tertiaryAccent: 'steel' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'oracle',
        name: t('settings.appearance.themes.oracle.name'),
        description: t('settings.appearance.themes.oracle.description'),
        accent: 'crimson' as AccentColor,
        secondaryAccent: 'wine' as AccentColor,
        tertiaryAccent: 'platinum' as AccentColor,
        surface: 'cloud' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'adobe',
        name: t('settings.appearance.themes.adobe.name'),
        description: t('settings.appearance.themes.adobe.description'),
        accent: 'vermillion' as AccentColor,
        secondaryAccent: 'rust' as AccentColor,
        tertiaryAccent: 'titanium' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'salesforce',
        name: t('settings.appearance.themes.salesforce.name'),
        description: t('settings.appearance.themes.salesforce.description'),
        accent: 'blue' as AccentColor,
        surface: 'cloud' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'paypal',
        name: t('settings.appearance.themes.paypal.name'),
        description: t('settings.appearance.themes.paypal.description'),
        accent: 'blue' as AccentColor,
        secondaryAccent: 'indigo' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'microsoft',
        name: t('settings.appearance.themes.microsoft.name'),
        description: t('settings.appearance.themes.microsoft.description'),
        accent: 'blue' as AccentColor,
        surface: 'cloud' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'google',
        name: t('settings.appearance.themes.google.name'),
        description: t('settings.appearance.themes.google.description'),
        accent: 'blue' as AccentColor,
        secondaryAccent: 'red' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
          id: 'apple-inc',
          name: t('settings.appearance.themes.appleInc.name'),
          description: t('settings.appearance.themes.appleInc.description'),
          accent: 'platinum' as AccentColor,
          secondaryAccent: 'titanium' as AccentColor,
          tertiaryAccent: 'steel' as AccentColor,
          surface: 'snow' as SurfaceStyle,
          radius: 1.25,
          typography: 'default' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 0.95,
          depth: 'flat' as DepthStyle,
          motion: 'reduced' as MotionPreference,
          official: true,
        },
      {
        id: 'tesla',
        name: t('settings.appearance.themes.tesla.name'),
        description: t('settings.appearance.themes.tesla.description'),
        accent: 'red' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'nasa',
        name: t('settings.appearance.themes.nasa.name'),
        description: t('settings.appearance.themes.nasa.description'),
        accent: 'blue' as AccentColor,
        surface: 'cosmos' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'amazon',
        name: t('settings.appearance.themes.amazon.name'),
        description: t('settings.appearance.themes.amazon.description'),
        accent: 'orange' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'twitter',
        name: t('settings.appearance.themes.twitter.name'),
        description: t('settings.appearance.themes.twitter.description'),
        accent: 'sky' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'instagram',
        name: t('settings.appearance.themes.instagram.name'),
        description: t('settings.appearance.themes.instagram.description'),
        accent: 'purple' as AccentColor,
        secondaryAccent: 'pink' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'youtube',
        name: t('settings.appearance.themes.youtube.name'),
        description: t('settings.appearance.themes.youtube.description'),
        accent: 'red' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'github',
        name: t('settings.appearance.themes.github.name'),
        description: t('settings.appearance.themes.github.description'),
        accent: 'emerald' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'discord',
        name: t('settings.appearance.themes.discord.name'),
        description: t('settings.appearance.themes.discord.description'),
        accent: 'indigo' as AccentColor,
        surface: 'void' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
          id: 'aliexpress',
          name: t('settings.appearance.themes.aliexpress.name'),
          description: t('settings.appearance.themes.aliexpress.description'),
          accent: 'orange' as AccentColor,
          secondaryAccent: 'red' as AccentColor,
          surface: 'daylight' as SurfaceStyle,
          radius: 0.75,
          typography: 'comfortable' as TypographyScale,
          contrast: 'standard' as ContrastMode,
          density: 1,
          depth: 'soft' as DepthStyle,
          motion: 'default' as MotionPreference,
          official: true,
        },
      {
        id: 'mastercard',
        name: t('settings.appearance.themes.mastercard.name'),
        description: t('settings.appearance.themes.mastercard.description'),
        accent: 'red' as AccentColor,
        secondaryAccent: 'orange' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'mcdonalds',
        name: t('settings.appearance.themes.mcdonalds.name'),
        description: t('settings.appearance.themes.mcdonalds.description'),
        accent: 'gold' as AccentColor,
        secondaryAccent: 'red' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.75,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'netflix',
        name: t('settings.appearance.themes.netflix.name'),
        description: t('settings.appearance.themes.netflix.description'),
        accent: 'red' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'sapphire-prestige',
        name: t('settings.appearance.themes.sapphirePrestige.name'),
        description: t('settings.appearance.themes.sapphirePrestige.description'),
        accent: 'sapphire' as AccentColor,
        surface: 'midnight' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'spotify',
        name: t('settings.appearance.themes.spotify.name'),
        description: t('settings.appearance.themes.spotify.description'),
        accent: 'lime' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    
    ],
    retro: [
      {
        id: '80s-neon',
        name: t('settings.appearance.themes.eightiesNeon.name'),
        description: t('settings.appearance.themes.eightiesNeon.description'),
        accent: 'neon-pink' as AccentColor,
        secondaryAccent: 'neon-cyan' as AccentColor,
        tertiaryAccent: 'neon-blue' as AccentColor,
        surface: 'matrix' as SurfaceStyle,
        radius: 0,
        typography: 'compact' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'vaporwave',
        name: t('settings.appearance.themes.vaporwave.name'),
        description: t('settings.appearance.themes.vaporwave.description'),
        accent: 'pastel-pink' as AccentColor,
        secondaryAccent: 'aqua' as AccentColor,
        tertiaryAccent: 'periwinkle' as AccentColor,
        surface: 'laser' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'synthwave',
        name: t('settings.appearance.themes.synthwave.name'),
        description: t('settings.appearance.themes.synthwave.description'),
        accent: 'tangerine' as AccentColor,
        secondaryAccent: 'amethyst' as AccentColor,
        tertiaryAccent: 'wisteria' as AccentColor,
        surface: 'plasma' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'retro-gaming',
        name: t('settings.appearance.themes.retroGaming.name'),
        description: t('settings.appearance.themes.retroGaming.description'),
        accent: 'neon-green' as AccentColor,
        secondaryAccent: 'neon-pink' as AccentColor,
        tertiaryAccent: 'neon-cyan' as AccentColor,
        surface: 'matrix' as SurfaceStyle,
        radius: 0,
        typography: 'compact' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'marble-elegance',
        name: t('settings.appearance.themes.marbleElegance.name'),
        description: t('settings.appearance.themes.marbleElegance.description'),
        accent: 'graphite' as AccentColor,
        surface: 'marble' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
    ],
    creative: [
      {
        id: 'artistic-vision',
        name: t('settings.appearance.themes.artisticVision.name'),
        description: t('settings.appearance.themes.artisticVision.description'),
        accent: 'amethyst' as AccentColor,
        secondaryAccent: 'orchid' as AccentColor,
        tertiaryAccent: 'lavender' as AccentColor,
        surface: 'gallery' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'colorful-canvas',
        name: t('settings.appearance.themes.colorfulCanvas.name'),
        description: t('settings.appearance.themes.colorfulCanvas.description'),
        accent: 'neon-pink' as AccentColor,
        secondaryAccent: 'neon-cyan' as AccentColor,
        tertiaryAccent: 'neon-yellow' as AccentColor,
        surface: 'artistic-creative' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'design-studio',
        name: t('settings.appearance.themes.designStudio.name'),
        description: t('settings.appearance.themes.designStudio.description'),
        accent: 'cerulean' as AccentColor,
        secondaryAccent: 'aqua' as AccentColor,
        surface: 'studio' as SurfaceStyle,
        radius: 1,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'creative-spark',
        name: t('settings.appearance.themes.creativeSpark.name'),
        description: t('settings.appearance.themes.creativeSpark.description'),
        accent: 'fuchsia' as AccentColor,
        secondaryAccent: 'magenta' as AccentColor,
        tertiaryAccent: 'violet' as AccentColor,
        surface: 'aurora' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'pastel-dreams',
        name: t('settings.appearance.themes.pastelDreams.name'),
        description: t('settings.appearance.themes.pastelDreams.description'),
        accent: 'pastel-pink' as AccentColor,
        secondaryAccent: 'pastel-blue' as AccentColor,
        tertiaryAccent: 'pastel-purple' as AccentColor,
        surface: 'cloud' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.1,
        depth: 'soft' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      }
    
    ],
    professional: [
      {
        id: 'executive-suite',
        name: t('settings.appearance.themes.executiveSuite.name'),
        description: t('settings.appearance.themes.executiveSuite.description'),
        accent: 'navy' as AccentColor,
        secondaryAccent: 'sapphire' as AccentColor,
        surface: 'premium' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.95,
        depth: 'soft' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'corporate-power',
        name: t('settings.appearance.themes.corporatePower.name'),
        description: t('settings.appearance.themes.corporatePower.description'),
        accent: 'graphite' as AccentColor,
        secondaryAccent: 'steel' as AccentColor,
        tertiaryAccent: 'iron' as AccentColor,
        surface: 'professional-corporate' as SurfaceStyle,
        radius: 0.5,
        typography: 'compact' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.9,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'business-class',
        name: t('settings.appearance.themes.businessClass.name'),
        description: t('settings.appearance.themes.businessClass.description'),
        accent: 'royal' as AccentColor,
        secondaryAccent: 'platinum' as AccentColor,
        surface: 'elegant' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'boardroom',
        name: t('settings.appearance.themes.boardroom.name'),
        description: t('settings.appearance.themes.boardroom.description'),
        accent: 'charcoal' as AccentColor,
        secondaryAccent: 'slate' as AccentColor,
        surface: 'sophisticated' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'prestige',
        name: t('settings.appearance.themes.prestige.name'),
        description: t('settings.appearance.themes.prestige.description'),
        accent: 'gold' as AccentColor,
        secondaryAccent: 'champagne' as AccentColor,
        surface: 'luxury' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'enterprise',
        name: t('settings.appearance.themes.enterprise.name'),
        description: t('settings.appearance.themes.enterprise.description'),
        accent: 'cobalt' as AccentColor,
        secondaryAccent: 'azure' as AccentColor,
        surface: 'city' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'minimal-light',
          name: t('settings.appearance.themes.minimalLight.name'),
          description: t('settings.appearance.themes.minimalLight.description'),
        accent: 'mono' as AccentColor,
        surface: 'daylight' as SurfaceStyle,
        radius: 0,
        typography: 'compact' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'navy-professional',
        name: t('settings.appearance.themes.navyProfessional.name'),
        description: t('settings.appearance.themes.navyProfessional.description'),
        accent: 'navy' as AccentColor,
        surface: 'slate' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'platinum-modern',
        name: t('settings.appearance.themes.platinumModern.name'),
        description: t('settings.appearance.themes.platinumModern.description'),
        accent: 'platinum' as AccentColor,
        surface: 'moonlight' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'silver-modern',
        name: t('settings.appearance.themes.silverModern.name'),
        description: t('settings.appearance.themes.silverModern.description'),
        accent: 'silver' as AccentColor,
        surface: 'ash' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'steel-professional',
        name: t('settings.appearance.themes.steelProfessional.name'),
        description: t('settings.appearance.themes.steelProfessional.description'),
        accent: 'steel' as AccentColor,
        surface: 'mist' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'titanium-tech',
        name: t('settings.appearance.themes.titaniumTech.name'),
        description: t('settings.appearance.themes.titaniumTech.description'),
        accent: 'titanium' as AccentColor,
        surface: 'noir' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    
    ],
    minimalist: [
      {
        id: 'pure-minimal',
        name: t('settings.appearance.themes.pureMinimal.name'),
        description: t('settings.appearance.themes.pureMinimal.description'),
        accent: 'pure' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0.5,
        typography: 'compact' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.9,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'clean-slate',
        name: t('settings.appearance.themes.cleanSlate.name'),
        description: t('settings.appearance.themes.cleanSlate.description'),
        accent: 'graphite' as AccentColor,
        surface: 'ivory' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'essence',
        name: t('settings.appearance.themes.essence.name'),
        description: t('settings.appearance.themes.essence.description'),
        accent: 'mono' as AccentColor,
        surface: 'minimal-clean' as SurfaceStyle,
        radius: 0,
        typography: 'compact' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.85,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'breath',
        name: t('settings.appearance.themes.breath.name'),
        description: t('settings.appearance.themes.breath.description'),
        accent: 'silver' as AccentColor,
        surface: 'pearl' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.05,
        depth: 'soft' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'void-minimal',
        name: t('settings.appearance.themes.voidMinimal.name'),
        description: t('settings.appearance.themes.voidMinimal.description'),
        accent: 'pure' as AccentColor,
        surface: 'void' as SurfaceStyle,
        radius: 0.5,
        typography: 'compact' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 0.9,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      }
    
    
    ],
    vibrant: [
      {
        id: 'neon-explosion',
        name: t('settings.appearance.themes.neonExplosion.name'),
        description: t('settings.appearance.themes.neonExplosion.description'),
        accent: 'neon-pink' as AccentColor,
        secondaryAccent: 'neon-green' as AccentColor,
        tertiaryAccent: 'neon-blue' as AccentColor,
        surface: 'neon' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.15,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'electric-vibe',
        name: t('settings.appearance.themes.electricVibe.name'),
        description: t('settings.appearance.themes.electricVibe.description'),
        accent: 'neon-cyan' as AccentColor,
        secondaryAccent: 'neon-yellow' as AccentColor,
        surface: 'laser' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'rainbow-burst',
        name: t('settings.appearance.themes.rainbowBurst.name'),
        description: t('settings.appearance.themes.rainbowBurst.description'),
        accent: 'fuchsia' as AccentColor,
        secondaryAccent: 'lime' as AccentColor,
        tertiaryAccent: 'cyan' as AccentColor,
        surface: 'colorful-rainbow' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.15,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'sunset-fury',
        name: t('settings.appearance.themes.sunsetFury.name'),
        description: t('settings.appearance.themes.sunsetFury.description'),
        accent: 'vermillion' as AccentColor,
        secondaryAccent: 'tangerine' as AccentColor,
        tertiaryAccent: 'canary' as AccentColor,
        surface: 'firelight' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'plasma-core',
        name: t('settings.appearance.themes.plasmaCore.name'),
        description: t('settings.appearance.themes.plasmaCore.description'),
        accent: 'neon-purple' as AccentColor,
        secondaryAccent: 'neon-orange' as AccentColor,
        surface: 'plasma' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'energy-rush',
        name: t('settings.appearance.themes.energyRush.name'),
        description: t('settings.appearance.themes.energyRush.description'),
        accent: 'chartreuse' as AccentColor,
        secondaryAccent: 'lime' as AccentColor,
        tertiaryAccent: 'neon-green' as AccentColor,
        surface: 'energetic-vibrant' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.15,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    
    ],
    aesthetic: [
      {
        id: 'muted-90s',
        name: t('settings.appearance.themes.muted90s.name'),
        description: t('settings.appearance.themes.muted90s.description'),
        accent: 'rust' as AccentColor,
        secondaryAccent: 'khaki' as AccentColor,
        surface: '90s-muted' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'dispatch',
        name: t('settings.appearance.themes.dispatch.name'),
        description: t('settings.appearance.themes.dispatch.description'),
        accent: 'dispatch-blue' as AccentColor,
        secondaryAccent: 'azure' as AccentColor,
        tertiaryAccent: 'cyan' as AccentColor,
        surface: 'dispatch-modern' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'teardown',
        name: t('settings.appearance.themes.teardown.name'),
        description: t('settings.appearance.themes.teardown.description'),
        accent: 'copper' as AccentColor,
        secondaryAccent: 'rust' as AccentColor,
        surface: 'retro' as SurfaceStyle,
        radius: 0,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'towel',
        name: t('settings.appearance.themes.towel.name'),
        description: t('settings.appearance.themes.towel.description'),
        accent: 'beige' as AccentColor,
        secondaryAccent: 'vanilla' as AccentColor,
        surface: 'silk' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'shit',
        name: t('settings.appearance.themes.shit.name'),
        description: t('settings.appearance.themes.shit.description'),
        accent: 'rust' as AccentColor,
        secondaryAccent: 'copper' as AccentColor,
        surface: 'mahogany' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'luck',
        name: t('settings.appearance.themes.luck.name'),
        description: t('settings.appearance.themes.luck.description'),
        accent: 'chartreuse' as AccentColor,
        secondaryAccent: 'gold' as AccentColor,
        surface: 'starlight' as SurfaceStyle,
        radius: 1.25,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    
    ],
    anime: [
      {
        id: 'anime',
        name: t('settings.appearance.themes.anime.name'),
        description: t('settings.appearance.themes.anime.description'),
        accent: 'magenta' as AccentColor,
        secondaryAccent: 'fuchsia' as AccentColor,
        surface: 'twilight' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'berserk',
        name: t('settings.appearance.themes.berserk.name'),
        description: t('settings.appearance.themes.berserk.description'),
        accent: 'red' as AccentColor,
        secondaryAccent: 'crimson' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'calamity',
        name: t('settings.appearance.themes.calamity.name'),
        description: t('settings.appearance.themes.calamity.description'),
        accent: 'violet' as AccentColor,
        secondaryAccent: 'magenta' as AccentColor,
        surface: 'cosmos' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'chainsaw-man',
        name: t('settings.appearance.themes.chainsawMan.name'),
        description: t('settings.appearance.themes.chainsawMan.description'),
        accent: 'crimson' as AccentColor,
        secondaryAccent: 'yellow' as AccentColor,
        surface: 'void' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'demon-slayer',
        name: t('settings.appearance.themes.demonSlayer.name'),
        description: t('settings.appearance.themes.demonSlayer.description'),
        accent: 'azure' as AccentColor,
        secondaryAccent: 'crimson' as AccentColor,
        surface: 'nightfall' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'drums-of-liberation',
        name: t('settings.appearance.themes.drumsOfLiberation.name'),
        description: t('settings.appearance.themes.drumsOfLiberation.description'),
        accent: 'gold' as AccentColor,
        secondaryAccent: 'snow' as AccentColor,
        tertiaryAccent: 'cream' as AccentColor,
        surface: 'one-piece-white' as SurfaceStyle,
        radius: 1.5,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'enhanced' as MotionPreference,
        official: true,
      },
      {
        id: 'gear-5',
        name: t('settings.appearance.themes.gear5.name'),
        description: t('settings.appearance.themes.gear5.description'),
        accent: 'honey' as AccentColor,
        secondaryAccent: 'butter' as AccentColor,
        tertiaryAccent: 'canary' as AccentColor,
        surface: 'one-piece-joy' as SurfaceStyle,
        radius: 1,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'hunter-x-hunter',
        name: t('settings.appearance.themes.hunterXHunter.name'),
        description: t('settings.appearance.themes.hunterXHunter.description'),
        accent: 'azure' as AccentColor,
        secondaryAccent: 'emerald' as AccentColor,
        surface: 'daylight' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1.05,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'jujutsu-kaisen',
        name: t('settings.appearance.themes.jujutsuKaisen.name'),
        description: t('settings.appearance.themes.jujutsuKaisen.description'),
        accent: 'royal' as AccentColor,
        secondaryAccent: 'amethyst' as AccentColor,
        surface: 'jujutsu-kaisen' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'made-in-abyss',
        name: t('settings.appearance.themes.madeInAbyss.name'),
        description: t('settings.appearance.themes.madeInAbyss.description'),
        accent: 'violet' as AccentColor,
        surface: 'midnight' as SurfaceStyle,
        radius: 0.75,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'manga',
        name: t('settings.appearance.themes.manga.name'),
        description: t('settings.appearance.themes.manga.description'),
        accent: 'mono' as AccentColor,
        surface: 'snow' as SurfaceStyle,
        radius: 0,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'one-piece',
        name: t('settings.appearance.themes.onePiece.name'),
        description: t('settings.appearance.themes.onePiece.description'),
        accent: 'blue' as AccentColor,
        secondaryAccent: 'red' as AccentColor,
        surface: 'harbor' as SurfaceStyle,
        radius: 1,
        typography: 'comfortable' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    ],
    horror: [
      {
        id: 'outlast',
        name: t('settings.appearance.themes.outlast.name'),
        description: t('settings.appearance.themes.outlast.description'),
        accent: 'crimson' as AccentColor,
        surface: 'outlast-horror' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'phasmophobia',
        name: t('settings.appearance.themes.phasmophobia.name'),
        description: t('settings.appearance.themes.phasmophobia.description'),
        accent: 'periwinkle' as AccentColor,
        secondaryAccent: 'amethyst' as AccentColor,
        surface: 'phasmophobia-eerie' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'standard' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'reduced' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-1',
        name: t('settings.appearance.themes.fnaf1.name'),
        description: t('settings.appearance.themes.fnaf1.description'),
        accent: 'vermillion' as AccentColor,
        secondaryAccent: 'tangerine' as AccentColor,
        tertiaryAccent: 'rust' as AccentColor,
        surface: 'midnight' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-2',
        name: t('settings.appearance.themes.fnaf2.name'),
        description: t('settings.appearance.themes.fnaf2.description'),
        accent: 'tangerine' as AccentColor,
        secondaryAccent: 'canary' as AccentColor,
        tertiaryAccent: 'amber' as AccentColor,
        surface: 'obsidian' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-3',
        name: t('settings.appearance.themes.fnaf3.name'),
        description: t('settings.appearance.themes.fnaf3.description'),
        accent: 'jade' as AccentColor,
        secondaryAccent: 'chartreuse' as AccentColor,
        tertiaryAccent: 'emerald' as AccentColor,
        surface: 'noir' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-4',
        name: t('settings.appearance.themes.fnaf4.name'),
        description: t('settings.appearance.themes.fnaf4.description'),
        accent: 'crimson' as AccentColor,
        secondaryAccent: 'wine' as AccentColor,
        tertiaryAccent: 'rose' as AccentColor,
        surface: 'void' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-sister-location',
        name: t('settings.appearance.themes.fnafSisterLocation.name'),
        description: t('settings.appearance.themes.fnafSisterLocation.description'),
        accent: 'azure' as AccentColor,
        secondaryAccent: 'cerulean' as AccentColor,
        tertiaryAccent: 'sky' as AccentColor,
        surface: 'abyss' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-pizzeria-simulator',
        name: t('settings.appearance.themes.fnafPizzeriaSimulator.name'),
        description: t('settings.appearance.themes.fnafPizzeriaSimulator.description'),
        accent: 'amber' as AccentColor,
        secondaryAccent: 'honey' as AccentColor,
        tertiaryAccent: 'gold' as AccentColor,
        surface: 'pitch' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-ultimate-custom-night',
        name: t('settings.appearance.themes.fnafUltimateCustomNight.name'),
        description: t('settings.appearance.themes.fnafUltimateCustomNight.description'),
        accent: 'magenta' as AccentColor,
        secondaryAccent: 'fuchsia' as AccentColor,
        tertiaryAccent: 'rose' as AccentColor,
        surface: 'coal' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-help-wanted',
        name: t('settings.appearance.themes.fnafHelpWanted.name'),
        description: t('settings.appearance.themes.fnafHelpWanted.description'),
        accent: 'violet' as AccentColor,
        secondaryAccent: 'purple' as AccentColor,
        tertiaryAccent: 'lavender' as AccentColor,
        surface: 'jet' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-security-breach',
        name: t('settings.appearance.themes.fnafSecurityBreach.name'),
        description: t('settings.appearance.themes.fnafSecurityBreach.description'),
        accent: 'neon-pink' as AccentColor,
        secondaryAccent: 'neon-purple' as AccentColor,
        tertiaryAccent: 'neon-cyan' as AccentColor,
        surface: 'carbon' as SurfaceStyle,
        radius: 0.75,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'fnaf-ruin',
        name: t('settings.appearance.themes.fnafRuin.name'),
        description: t('settings.appearance.themes.fnafRuin.description'),
        accent: 'crimson' as AccentColor,
        secondaryAccent: 'rust' as AccentColor,
        tertiaryAccent: 'copper' as AccentColor,
        surface: 'nightfall' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    ],
    cyberpunk: [
      {
        id: 'cyberpunk',
        name: t('settings.appearance.themes.cyberpunk.name'),
        description: t('settings.appearance.themes.cyberpunk.description'),
        accent: 'neon-pink' as AccentColor,
        secondaryAccent: 'neon-blue' as AccentColor,
        tertiaryAccent: 'neon-cyan' as AccentColor,
        surface: 'cyber' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1.05,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'cyberpunk-2077',
        name: t('settings.appearance.themes.cyberpunk2077.name'),
        description: t('settings.appearance.themes.cyberpunk2077.description'),
        accent: 'fuchsia' as AccentColor,
        secondaryAccent: 'cyan' as AccentColor,
        surface: 'cyberpunk' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'neon-cyberpunk',
        name: t('settings.appearance.themes.neonCyberpunk.name'),
        description: t('settings.appearance.themes.neonCyberpunk.description'),
        accent: 'fuchsia' as AccentColor,
        secondaryAccent: 'cyan' as AccentColor,
        tertiaryAccent: 'neon-purple' as AccentColor,
        surface: 'cyber' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'elevated' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'blade-runner',
        name: t('settings.appearance.themes.bladeRunner.name'),
        description: t('settings.appearance.themes.bladeRunner.description'),
        accent: 'crimson' as AccentColor,
        surface: 'void' as SurfaceStyle,
        radius: 0.5,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'soft' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'matrix',
        name: t('settings.appearance.themes.matrix.name'),
        description: t('settings.appearance.themes.matrix.description'),
        accent: 'lime' as AccentColor,
        surface: 'noir' as SurfaceStyle,
        radius: 0,
        typography: 'default' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 1,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    ],
    programming: [
      {
        id: 'pip-boy',
        name: t('settings.appearance.themes.pipBoy.name'),
        description: t('settings.appearance.themes.pipBoy.description'),
        accent: 'chartreuse' as AccentColor,
        surface: 'programming-terminal' as SurfaceStyle,
        radius: 0,
        typography: 'compact' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 0.9,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      },
      {
        id: 'programming',
        name: t('settings.appearance.themes.programming.name'),
        description: t('settings.appearance.themes.programming.description'),
        accent: 'cyan' as AccentColor,
        secondaryAccent: 'azure' as AccentColor,
        surface: 'noir' as SurfaceStyle,
        radius: 0.5,
        typography: 'compact' as TypographyScale,
        contrast: 'bold' as ContrastMode,
        density: 0.95,
        depth: 'flat' as DepthStyle,
        motion: 'default' as MotionPreference,
        official: true,
      }
    
    
    ],
    }),
    [t]
  )

  // Flatten official themes for compatibility
  const officialThemes = useMemo(
    () => [
      ...officialThemesGroups.basic,
      ...officialThemesGroups.games,
      ...officialThemesGroups.extraordinary,
      ...(officialThemesGroups.nature || []),
      ...(officialThemesGroups.corporate || []),
      ...(officialThemesGroups.retro || []),
      ...(officialThemesGroups.creative || []),
      ...(officialThemesGroups.professional || []),
      ...(officialThemesGroups.minimalist || []),
      ...(officialThemesGroups.vibrant || []),
      ...(officialThemesGroups.aesthetic || []),
      ...(officialThemesGroups.anime || []),
      ...(officialThemesGroups.horror || []),
      ...(officialThemesGroups.cyberpunk || []),
      ...(officialThemesGroups.programming || []),
    ].filter((theme): theme is NonNullable<typeof theme> => theme != null && theme.id != null),
    [officialThemesGroups]
  )

  // Custom themes (stored in localStorage)
  const [customThemes, setCustomThemes] = useState<Array<{
    id: string
    name: string
    description?: string
    accent: AccentColor
    surface: SurfaceStyle
    radius: number
    typography: TypographyScale
    contrast: ContrastMode
    density: number
    depth: DepthStyle
    motion: MotionPreference
    createdAt: number
    official?: boolean
  }>>(() => {
    try {
      const stored = localStorage.getItem('aetheris-custom-themes')
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  })

  // Favorite themes (stored in localStorage)
  const [favoriteThemeIds, setFavoriteThemeIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('aetheris-favorite-themes')
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch {
      return new Set()
    }
  })

  const toggleFavoriteTheme = (themeId: string) => {
    const newFavorites = new Set(favoriteThemeIds)
    const isFavorite = newFavorites.has(themeId)
    
    if (isFavorite) {
      newFavorites.delete(themeId)
      toast({
        title: t('settings.appearance.themeRemovedFromFavorites'),
        description: t('settings.appearance.themeRemovedFromFavoritesDescription'),
      })
    } else {
      newFavorites.add(themeId)
      toast({
        title: t('settings.appearance.themeAddedToFavorites'),
        description: t('settings.appearance.themeAddedToFavoritesDescription'),
      })
    }
    
    setFavoriteThemeIds(newFavorites)
    localStorage.setItem('aetheris-favorite-themes', JSON.stringify(Array.from(newFavorites)))
  }

  const allThemes = useMemo(
    () => [...officialThemes, ...customThemes].filter((theme): theme is NonNullable<typeof theme> => theme != null && theme.id != null).sort((a, b) => {
      if (a.official && !b.official) return -1
      if (!a.official && b.official) return 1
      // Для кастомных тем сортируем по дате создания, для официальных - по id
      const aDate = !a.official && 'createdAt' in a ? ((a as any).createdAt || 0) : 0
      const bDate = !b.official && 'createdAt' in b ? ((b as any).createdAt || 0) : 0
      return bDate - aDate
    }),
    [officialThemes, customThemes]
  )

  // Featured themes (recommended) - randomly selected on each page load, but default-theme is always first
  const featuredThemes = useMemo(() => {
    // Always include default-theme first
    const defaultTheme = allThemes.find((theme) => theme.id === 'default-theme')
    if (!defaultTheme) return []

    // Get all other themes (excluding default-theme)
    const otherThemes = allThemes.filter((theme) => theme.id !== 'default-theme')

    // Shuffle array using Fisher-Yates algorithm
    const shuffled = [...otherThemes]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }

    // Take first 7 random themes and combine with default-theme
    const randomThemes = shuffled.slice(0, 7)
    return [defaultTheme, ...randomThemes]
  }, [allThemes])

  // Filter themes by search query
  const filterThemes = (themes: typeof officialThemesGroups.basic, query: string) => {
    if (!query.trim()) return themes
    const lowerQuery = query.toLowerCase()
    return themes.filter(
      (theme) =>
        theme.name.toLowerCase().includes(lowerQuery) ||
        (theme.description && theme.description.toLowerCase().includes(lowerQuery))
    )
  }

  // Apply all filters to themes
  const applyThemeFilters = (themes: typeof allThemes) => {
    return themes.filter((theme) => {
      // Typography filter
      if (themeFilters.typography && theme.typography !== themeFilters.typography) return false

      // Contrast filter
      if (themeFilters.contrast && theme.contrast !== themeFilters.contrast) return false

      // Depth filter
      if (themeFilters.depth && theme.depth !== themeFilters.depth) return false

      // Motion filter
      if (themeFilters.motion && theme.motion !== themeFilters.motion) return false

      // Radius filter (exact match)
      if (themeFilters.radius !== null) {
        const themeRadiusPx = Math.round(theme.radius * 16)
        const filterRadiusPx = themeFilters.radius
        // Exact match only
        if (themeRadiusPx !== filterRadiusPx) return false
      }

      // Group filter (check which group the theme belongs to)
      if (themeFilters.group) {
        const inGroup =
          (themeFilters.group === 'basic' && officialThemesGroups.basic.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'games' && officialThemesGroups.games.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'extraordinary' && officialThemesGroups.extraordinary.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'nature' && officialThemesGroups.nature?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'corporate' && officialThemesGroups.corporate?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'retro' && officialThemesGroups.retro?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'creative' && (officialThemesGroups.creative || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'professional' && (officialThemesGroups.professional || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'minimalist' && (officialThemesGroups.minimalist || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'vibrant' && (officialThemesGroups.vibrant || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'aesthetic' && (officialThemesGroups.aesthetic || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'anime' && (officialThemesGroups.anime || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'horror' && (officialThemesGroups.horror || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'cyberpunk' && (officialThemesGroups.cyberpunk || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'programming' && (officialThemesGroups.programming || [])?.some((t) => t.id === theme.id)) ||
          (themeFilters.group === 'custom' && customThemes.some((t) => t.id === theme.id))
        if (!inGroup) return false
      }

      return true
    })
  }

  const radiusIsDefault = Math.abs(radius - DEFAULT_RADIUS) < 0.005
  const densityIsDefault = Math.abs(density - 1) < 0.001

  const densityPercent = Math.round((density - 1) * 100)
  const densityLabel =
    densityPercent === 0
      ? t('settings.appearance.standardSpacing')
      : densityPercent > 0
        ? `${t('settings.appearance.expandedBy')} ${densityPercent}%`
        : `${t('settings.appearance.condensedBy')} ${Math.abs(densityPercent)}%`
  const previewScale = TYPOGRAPHY_SCALES[typography]?.scale ?? 1
  const previewShadowMap: Record<DepthStyle, string> = {
    flat: '0 1px 2px rgba(15, 23, 42, 0.05)',
    soft: '0 18px 40px rgba(15, 23, 42, 0.12)',
    elevated: '0 30px 70px rgba(15, 23, 42, 0.22)',
    hard: '0 0 0 2px rgba(15, 23, 42, 0.5)',
  }
  const previewShadow = previewShadowMap[depth]
  const previewBackground = 'hsl(var(--background))'
  const previewGap = 18 * density
  const previewPadding = 24 * density
  const previewMotionNote = motion === 'reduced' ? 'Motion minimized' : 'Animations enabled'

  const handleCreateTheme = () => {
    if (!themeName.trim()) {
      toast({
        title: t('settings.appearance.themeNameRequired'),
        description: t('settings.appearance.themeNameRequiredDescription'),
        variant: 'destructive',
      })
      return
    }

    const newTheme = {
      id: `theme-${Date.now()}`,
      name: themeName.trim(),
      description: t('settings.appearance.customThemeDescription', { accent: activeAccent?.label ?? t('settings.appearance.custom'), surface: activeSurface?.label ?? t('settings.appearance.custom') }),
      accent,
      surface,
      radius,
      typography,
      contrast,
      density,
      depth,
      motion,
      createdAt: Date.now(),
      official: false,
    }

    const updated = [...customThemes, newTheme]
    setCustomThemes(updated)
    localStorage.setItem('aetheris-custom-themes', JSON.stringify(updated))
    setThemeName('')
    toast({
      title: t('settings.appearance.themeCreated'),
      description: t('settings.appearance.themeCreatedDescription', { name: newTheme.name }),
    })
  }

  const handleApplyTheme = (theme: typeof allThemes[number]) => {
    // Применяем все параметры темы через метод applyTheme для атомарного обновления
    const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
    
    // Всегда используем applyTheme для атомарного обновления всех параметров
    applyTheme({
      accent: theme.accent,
      secondaryAccent: themeWithAccents.secondaryAccent,
      tertiaryAccent: themeWithAccents.tertiaryAccent,
      surface: theme.surface,
      radius: theme.radius,
      typography: theme.typography,
      contrast: theme.contrast,
      depth: theme.depth,
      motion: theme.motion,
    })
    // Don't change density - keep user's current setting
    
    toast({
      title: t('settings.appearance.themeApplied'),
      description: t('settings.appearance.themeAppliedDescription', { name: theme.name }),
    })
  }

  const handleDeleteTheme = (themeId: string) => {
    const updated = customThemes.filter((t) => t.id !== themeId)
    setCustomThemes(updated)
    localStorage.setItem('aetheris-custom-themes', JSON.stringify(updated))
    toast({
      title: t('settings.appearance.themeDeleted'),
      description: t('settings.appearance.themeDeletedDescription'),
    })
  }

  const handleImportTheme = () => {
    try {
      const parsed = JSON.parse(importValue)
      if (
        parsed.accent &&
        parsed.surface &&
        typeof parsed.radius === 'number' &&
        parsed.typography &&
        parsed.contrast &&
        typeof parsed.density === 'number' &&
        parsed.depth &&
        parsed.motion
      ) {
        setAccent(parsed.accent)
        setSurface(parsed.surface)
        setRadius(parsed.radius)
        setTypography(parsed.typography)
        setContrast(parsed.contrast)
        setDensity(parsed.density)
        setDepth(parsed.depth)
        setMotion(parsed.motion)
        setImportValue('')
        setShowImportDialog(false)
        toast({
          title: t('settings.appearance.themeImported'),
          description: t('settings.appearance.themeImportedDescription'),
        })
      } else {
        throw new Error('Invalid theme format')
      }
    } catch (error) {
      toast({
        title: t('settings.appearance.importFailed'),
        description: t('settings.appearance.importFailedDescription'),
        variant: 'destructive',
      })
    }
  }

  // Render theme card component
  const renderThemeCard = (
    theme: typeof allThemes[number],
    isActive: boolean,
    onApply: () => void,
    onShowDescription?: (e: React.MouseEvent) => void
  ) => {
    const isFavorite = favoriteThemeIds.has(theme.id)
    const themeAccent = accentOptionsByValue[theme.accent]
    const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
    const themeSecondaryAccent = themeWithAccents.secondaryAccent ? accentOptionsByValue[themeWithAccents.secondaryAccent] : null
    const themeTertiaryAccent = themeWithAccents.tertiaryAccent ? accentOptionsByValue[themeWithAccents.tertiaryAccent] : null
    const themeSurface = surfaceOptionsByValue[theme.surface]
    const allAccents = [themeAccent, themeSecondaryAccent, themeTertiaryAccent].filter(Boolean) as NonNullable<typeof themeAccent>[]

    return (
      <Card
        key={theme.id}
        className={cn(
          'relative flex flex-col overflow-hidden transition-all duration-200',
          'hover:border-primary/40 hover:bg-muted/40',
          isActive && 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/40'
        )}
      >
        <CardHeader className="p-3 pb-2 sm:p-3.5 sm:pb-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-xs font-semibold truncate flex items-center gap-2 min-w-0">
              <span className="truncate">{theme.name}</span>
              {theme.official && (
                <Badge variant="outline" className="text-[9px] px-1.5 py-0 shrink-0 font-medium text-muted-foreground border-border/60">
                  {t('settings.appearance.official')}
                </Badge>
              )}
            </CardTitle>
            {isActive && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
          </div>
        </CardHeader>
        <CardContent className="p-3 pt-0 sm:p-3.5 sm:pt-0 flex flex-col gap-2 sm:gap-2.5">
          {/* Превью: в духе AppearanceOptionCard — border border-border/60, без своих теней */}
          <div
            className="relative h-10 rounded-[var(--radius-sm)] border border-border/60 cursor-pointer overflow-hidden transition-colors hover:border-primary/30"
            onClick={onShowDescription}
            style={{
              borderRadius: `min(${Math.max(6, theme.radius * 12)}px, 10px)`,
              backgroundColor: themeSurface ? `hsl(${themeSurface.tone.background})` : 'hsl(var(--background))',
            }}
          >
            {allAccents.length > 0 && (
              <div
                className="absolute left-0 top-0 bottom-0 w-1"
                style={{
                  backgroundColor: `hsl(${allAccents[0].tone})`,
                  borderTopLeftRadius: `min(${Math.max(6, theme.radius * 12)}px, 10px)`,
                  borderBottomLeftRadius: `min(${Math.max(6, theme.radius * 12)}px, 10px)`,
                }}
              />
            )}
            {allAccents.length > 0 && (
              <div
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  background:
                    allAccents.length > 1
                      ? `linear-gradient(110deg, ${allAccents.map((acc, i) => `hsl(${acc.tone}) ${(i / (allAccents.length - 1)) * 100}%`).join(', ')}, transparent 100%)`
                      : `linear-gradient(110deg, hsl(${allAccents[0].tone}) 0%, transparent 70%)`,
                }}
              />
            )}
            <div className="relative z-10 h-full flex items-center gap-2 pl-3 pr-2.5">
              {allAccents.map((acc, i) => (
                <div
                  key={i}
                  className="rounded-full shrink-0 shadow-sm"
                  style={{
                    width: i === 0 ? 12 : i === 1 ? 8 : 5,
                    height: i === 0 ? 12 : i === 1 ? 8 : 5,
                    backgroundColor: `hsl(${acc.tone})`,
                  }}
                />
              ))}
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground truncate">
            R{Math.round(theme.radius * 16)} · {TYPOGRAPHY_SCALES[theme.typography]?.label ?? theme.typography} · {contrastOptions.find((o) => o.value === theme.contrast)?.label ?? theme.contrast}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
              onClick={onShowDescription}
              title={t('settings.appearance.themeDescription')}
            >
              <Info className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn('h-7 w-7 shrink-0', isFavorite ? 'text-primary' : 'text-muted-foreground hover:text-foreground')}
              onClick={(e) => {
                e.stopPropagation()
                toggleFavoriteTheme(theme.id)
              }}
              title={isFavorite ? t('settings.appearance.removeFromFavorites') : t('settings.appearance.addToFavorites')}
            >
              <Star className={cn('h-3.5 w-3.5', isFavorite && 'fill-current')} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'h-7 flex-1 min-w-0 text-xs',
                isActive
                  ? 'text-primary bg-primary/5 hover:bg-primary/10'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              onClick={onApply}
            >
              {isActive ? (
                <>
                  <Check className="mr-1.5 h-3 w-3 shrink-0" />
                  <span className="truncate">{t('settings.appearance.active')}</span>
                </>
              ) : (
                <>
                  <Download className="mr-1.5 h-3 w-3 shrink-0" />
                  <span className="truncate">{t('settings.appearance.apply')}</span>
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Render theme group with limit
  const renderThemeGroup = (
    groupKey: string,
    groupName: string,
    themes: typeof officialThemesGroups.basic,
    limit: number = 6
  ) => {
    const filteredThemes = filterThemes(themes, themeSearchQuery)
    const isExpanded = expandedGroups[groupKey] || false
    const displayedThemes = isExpanded || filteredThemes.length <= limit ? filteredThemes : filteredThemes.slice(0, limit)
    const hasMore = filteredThemes.length > limit && !isExpanded

    if (filteredThemes.length === 0 && themeSearchQuery) return null

    return (
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-xs sm:text-sm font-semibold">{groupName}</Label>
            <p className="text-[10px] sm:text-xs text-muted-foreground">
              {filteredThemes.length} {filteredThemes.length === 1 ? t('settings.appearance.themeGroups.theme') : t('settings.appearance.themeGroups.themes')}
            </p>
          </div>
        </div>
        <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {displayedThemes.map((theme) => {
            const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
            const isActive =
              accent === theme.accent &&
              (secondaryAccent ?? undefined) === (themeWithAccents.secondaryAccent ?? undefined) &&
              (tertiaryAccent ?? undefined) === (themeWithAccents.tertiaryAccent ?? undefined) &&
              surface === theme.surface &&
              Math.abs(radius - theme.radius) < 0.01 &&
              typography === theme.typography &&
              contrast === theme.contrast &&
              depth === theme.depth &&
              motion === theme.motion

            return renderThemeCard(
              theme,
              isActive,
              () => handleApplyTheme(theme),
              (e) => handleShowDescription(e, { name: theme.name, description: theme.description || '' })
            )
          })}
        </div>
        {hasMore && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpandedGroups((prev) => ({ ...prev, [groupKey]: true }))}
            className="w-full"
          >
            {t('settings.appearance.showMore')} ({filteredThemes.length - limit} {t('settings.appearance.more')})
          </Button>
        )}
      </div>
    )
  }

  const handleResetToDefault = () => {
    setAccent('pure')
    setSurface('obsidian')
    setTypography('comfortable')
    setRadius(15 / 16) // 15px = 0.9375
    setContrast('standard')
    setDensity(1)
    setDepth('soft')
    setMotion('default')
    toast({
      title: t('settings.appearance.themeReset'),
      description: t('settings.appearance.themeResetDescription'),
    })
  }

  const feedPreviewItems = [
    {
      title: 'Collaborative editing spaces',
      meta: 'Mentor thread · 24 replies',
      status: 'Saved',
    },
    {
      title: 'Async rituals that actually work',
      meta: 'Course cohort · 18 learners',
      status: 'Followed',
    },
    {
      title: 'Starter kit: API-first newsroom',
      meta: 'Developer hub · Updated today',
      status: 'Pinned',
    },
  ]
  const trendingPreviewItems = [
    {
      title: 'Staging calm product launches',
      subtitle: 'Nova Rivera · 4.8k reads',
    },
    {
      title: 'Composable newsroom workflows',
      subtitle: 'Aetheris Labs · 3.9k reads',
    },
    {
      title: 'From idea to shipped in 48 hours',
      subtitle: 'Community panel · 3.1k reads',
    },
  ]

  const customAccentOption = accentOptionsByValue['custom']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="text-sm font-semibold">{t('settings.appearance.title')}</h2>
        <p className="text-xs text-muted-foreground">{t('settings.appearance.description')}</p>
      </div>

      <Tabs defaultValue="colors" className="w-full">
        <TabsList className="inline-flex h-auto items-center justify-start rounded-lg bg-muted/50 p-1 gap-1 flex-wrap">
          <TabsTrigger 
            value="colors" 
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=inactive]:text-muted-foreground"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>{t('settings.appearance.general')}</span>
          </TabsTrigger>
          <TabsTrigger 
            value="themes" 
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=inactive]:text-muted-foreground"
          >
            <Palette className="h-3.5 w-3.5" />
            <span>{t('settings.appearance.themesTab')}</span>
          </TabsTrigger>
          <TabsTrigger 
            value="style" 
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=inactive]:text-muted-foreground"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{t('settings.appearance.style')}</span>
          </TabsTrigger>
          <TabsTrigger 
            value="layout" 
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=inactive]:text-muted-foreground"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>{t('settings.appearance.layout')}</span>
          </TabsTrigger>
        </TabsList>

          <TabsContent value="colors" className="space-y-3 sm:space-y-4 mt-3 sm:mt-6">
        <section className="space-y-3 sm:space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
                  <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.themeMode')}</Label>
              <p className="text-xs sm:text-sm text-muted-foreground">
                    {t('settings.appearance.themeModeDescription')}
              </p>
            </div>
            <Badge variant="outline" className="self-start text-[10px] sm:text-xs">
                  {theme === 'system' ? `${t('settings.appearance.system')} (${resolvedTheme})` : `${t(`settings.appearance.${theme}`)} ${t('settings.appearance.theme')}`}
            </Badge>
          </div>
              <div className="grid gap-2 sm:gap-3 sm:grid-cols-3">
                {themeModeOptions.map((option) => (
                  <AppearanceOptionCard
                  key={option.value}
                    active={theme === option.value}
                    leading={<option.icon className="h-5 w-5" />}
                    label={t(`settings.appearance.${option.value}`)}
                    description={t(`settings.appearance.${option.value}Description`)}
                    onSelect={() => setTheme(option.value)}
                  />
                ))}
              </div>
            </section>

            <Separator />

            <section className="space-y-3 sm:space-y-4">
              <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="live-preview" className="overflow-hidden rounded-lg border border-border/60 bg-muted/10 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-1 focus-within:outline-none">
              <AccordionTrigger className="px-3 sm:px-4 py-2.5 sm:py-3 text-left hover:no-underline focus-visible:outline-none">
                <div className="flex w-full flex-col gap-0.5 pr-4 sm:pr-6">
                  <span className="text-xs sm:text-sm font-semibold">{t('settings.appearance.livePreviewTitle')}</span>
                  <span className="text-[10px] sm:text-xs font-normal text-muted-foreground">
                    {t('settings.appearance.livePreviewSubtitle')}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-3 sm:px-4 pb-3 sm:pb-4 pt-2">
                <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div
              className="rounded-xl border border-border/70 bg-background/95 text-foreground shadow-lg ring-1 ring-border/30 backdrop-blur-sm"
              style={{
                background: previewBackground,
                padding: `${previewPadding}px`,
                boxShadow: previewShadow,
                fontSize: `${previewScale}rem`,
              }}
            >
              <div className="flex flex-col" style={{ gap: `${previewGap}px` }}>
                <div className="flex flex-col gap-4 rounded-lg border border-border/70 bg-card/90 p-4 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        AE
                      </div>
                      <div>
                        <p className="text-sm font-semibold leading-none">{t('settings.appearance.aetherisCommunity')}</p>
                        <p className="text-xs text-muted-foreground">
                          {t('settings.appearance.headerChromeAdapts', { accent: activeAccent?.label ?? t('settings.appearance.accent') })}
                        </p>
                      </div>
                    </div>
                    <div className="hidden items-center gap-2 sm:flex">
                      <Button size="sm" className="gap-2">
                        <Sparkles className="h-4 w-4" />
                        {t('settings.appearance.newPost')}
                      </Button>
                      <Button variant="outline" size="icon">
                        <Bell className="h-4 w-4" />
                      </Button>
                  </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <Badge variant="outline" className="px-2 py-0.5 text-[11px] uppercase tracking-wide">
                      {activeSurface?.label ?? t('settings.appearance.surface')} {t('settings.appearance.surface')}
                    </Badge>
                    <span className="inline-flex items-center gap-1">
                      <Rows className="h-3 w-3" />
                      {typographyLabel}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <LayoutGrid className="h-3 w-3" />
                      {densityLabel}
                    </span>
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-xl border border-border/70 bg-card/95 p-5 shadow-sm">
                  <div
                    className="pointer-events-none absolute inset-0 opacity-[0.9]"
                    style={{
                      background:
                        'linear-gradient(135deg, hsl(var(--primary) / 0.18), hsl(var(--accent) / 0.08))',
                    }}
                  />
                  <div className="relative z-10 space-y-4">
                    <Badge className="w-fit rounded-full bg-primary/20 px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary">
                      {t('settings.appearance.heroSpotlight')}
                    </Badge>
                    <div className="flex flex-col gap-2">
                      <h4 className="text-lg font-semibold leading-snug">
                        {t('settings.appearance.calmerSurfaces')}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.appearance.heroMirrors')}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="border-primary/40 bg-primary/10 text-xs font-medium text-primary">
                          #product-design
                        </Badge>
                        <Badge variant="outline" className="border-primary/30 bg-primary/10 text-xs font-medium text-primary">
                          #community
                        </Badge>
                        <Badge variant="outline" className="border-primary/20 bg-primary/5 text-xs font-medium text-primary">
                          #developer-tools
                        </Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-background/80 text-[11px] font-semibold">NR</span>
                        Nova Rivera
                      </div>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {t('article.minRead', { minutes: 6 })}
                      </span>
                      <span className="inline-flex items-center gap-1 text-primary">
                        <Flame className="h-3.5 w-3.5" />
                        {t('trending.title')}
            </span>
                    </div>
                    <Button variant="outline" size="sm" className="w-full justify-between">
                      {t('settings.appearance.continueReading')}
                      <CornerDownRight className="h-4 w-4" />
                    </Button>
                    </div>
                  </div>

                <div className="rounded-lg border border-border/70 bg-card/90 p-4 shadow-sm">
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span>{t('settings.appearance.articleFeed')}</span>
                    <Badge variant="secondary" className="bg-primary/10 text-primary">
                      {t('settings.appearance.live')}
                    </Badge>
                  </div>
                  <ul className="mt-4 flex flex-col" style={{ gap: `${previewGap * 0.6}px` }}>
                    {feedPreviewItems.map((item, index) => (
                      <li key={item.title}>
                        <button
                          type="button"
                          className="group flex w-full items-start gap-3 rounded-lg border border-transparent bg-muted/20 p-3 text-left transition hover:border-primary/40 hover:bg-muted/30"
                        >
                          <span className="mt-1 inline-flex h-2 w-2 rounded-full bg-primary transition group-hover:scale-110" />
                          <div className="flex-1">
                            <p className="text-sm font-medium transition group-hover:text-primary">{item.title}</p>
                            <p className="text-xs text-muted-foreground">{item.meta}</p>
                          </div>
                          <Badge variant="outline" className="border-primary/30 px-2 py-0.5 text-[11px] uppercase tracking-wide text-primary">
                            {index === 0 ? t('settings.appearance.new') : item.status}
                          </Badge>
                </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <Card className="border-border/70 bg-card/90 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">{t('settings.appearance.trendingPreview')}</CardTitle>
                  <CardDescription>{t('settings.appearance.leaderboardWidgets')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {trendingPreviewItems.map((item, index) => (
                    <button
                      key={item.title}
                      type="button"
                      className="group flex w-full items-center justify-between rounded-lg border border-transparent bg-muted/20 px-3 py-2 text-left transition hover:border-primary/40 hover:bg-muted/30"
                    >
                      <div>
                        <p className="text-sm font-medium transition group-hover:text-primary">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.subtitle}</p>
                      </div>
                      <Badge variant="secondary" className="bg-primary/12 px-3 py-0.5 text-xs font-semibold text-primary">
                        #{index + 1}
                      </Badge>
                    </button>
                  ))}
      </CardContent>
    </Card>

              <Card className="border-border/70 bg-card/90 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">{t('settings.appearance.yourAdjustments')}</CardTitle>
                  <CardDescription className="text-xs">
                    {t('settings.appearance.snapshotOfSettings')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Palette className="h-4 w-4 text-primary" />
                    {activeAccent?.label ?? t('settings.appearance.accent')} {t('settings.appearance.accent')}
                  </div>
                  <p>{t('settings.appearance.surfacePaletteLabel')} {activeSurface?.label ?? '—'}</p>
                  <p>{t('settings.appearance.typographyScaleLabel')} {typographyLabel}</p>
                  <p>{t('settings.appearance.densityLabel')} {densityLabel}</p>
                  <p>{t('settings.appearance.motionLabel')} {previewMotionNote}</p>
                </CardContent>
              </Card>
            </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
            </section>
          </TabsContent>

          <TabsContent value="layout" className="space-y-4 sm:space-y-6 mt-3 sm:mt-6">
            <section className="space-y-3 sm:space-y-4">
              <div className="space-y-1">
                <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.articleLayout')}</Label>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {t('settings.appearance.articleLayoutDescription')}
                </p>
              </div>
              <div className="grid gap-2 sm:gap-3 md:grid-cols-3">
                {viewModeOptions(t).map((option: { value: 'default' | 'line' | 'square'; label: string; description: string; icon: LucideIcon }) => {
                  const Icon = option.icon
                  const isActive = viewMode === option.value

                  return (
                    <AppearanceOptionCard
                      key={option.value}
                      active={isActive}
                      leading={<Icon className="h-5 w-5" />}
                      label={option.label}
                      description={option.description}
                      onSelect={() => setViewMode(option.value)}
                      preview={
                        <div className="rounded-md border border-dashed bg-muted/10 p-2 text-muted-foreground" aria-hidden>
                          {option.value === 'default' ? (
                            <div className="space-y-1.5">
                              <div className="h-10 rounded-md bg-muted/40" />
                              <div className="space-y-0.5">
                                <span className="block h-1.5 w-10/12 rounded-full bg-muted/70" />
                                <span className="block h-1.5 w-8/12 rounded-full bg-muted/50" />
                              </div>
                            </div>
                          ) : option.value === 'line' ? (
                            <div className="space-y-1.5">
                              {[0, 1].map((row) => (
                                <div key={row} className="space-y-0.5">
                                  <span className="block h-1.5 w-full rounded-full bg-muted/70" />
                                  <span className="block h-1.5 w-11/12 rounded-full bg-muted/60" />
                                  <span className="block h-1.5 w-8/12 rounded-full bg-muted/50" />
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-1.5">
                              {[0, 1, 2, 3].map((index) => (
                                <div key={index} className="h-7 rounded-sm bg-muted/50" />
                              ))}
                            </div>
                          )}
                        </div>
                      }
                    />
              )
            })}
          </div>
        </section>

        <Separator />

            <section className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <Label className="text-sm font-semibold">{t('settings.appearance.contentDensity.title')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.appearance.contentDensity.description')}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDensity(1)}
                  disabled={densityIsDefault}
                  aria-label={t('settings.appearance.contentDensity.resetLabel')}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-3 rounded-lg border border-dashed p-4">
                <Slider
                  value={[density]}
                  min={0.85}
                  max={1.15}
                  step={0.05}
                  onValueChange={(value) => setDensity(value[0] ?? density)}
                  aria-label={t('settings.appearance.contentDensity.adjustLabel')}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>-15%</span>
                  <span>{t('settings.appearance.contentDensity.baseline')}</span>
                  <span>+15%</span>
                </div>
                <p className="text-xs text-muted-foreground">{densityLabel}</p>
              </div>
            </section>
          </TabsContent>

          <TabsContent value="style" className="space-y-4 sm:space-y-6 mt-3 sm:mt-6">
            <Card className="border-2 border-dashed border-primary/20 bg-muted/5">
              <CardHeader className="pb-3 sm:pb-4 p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <CardTitle className="text-sm sm:text-base font-semibold">{t('settings.appearance.themeBuilder')}</CardTitle>
                    <CardDescription className="text-[10px] sm:text-xs">
                      {t('settings.appearance.themeBuilderDescription')}
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetToDefault}
                    className="gap-1.5 sm:gap-2 shrink-0 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm self-start sm:self-auto"
                  >
                    <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    {t('settings.appearance.resetToDefault')}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6 pt-0">
        <section className="space-y-3 sm:space-y-4">
          <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.accentColor')}</Label>
            <p className="text-xs sm:text-sm text-muted-foreground">
                      {t('settings.appearance.accentColorDescription')}
            </p>
          </div>
              <div ref={accentDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsAccentDropdownOpen(!isAccentDropdownOpen)}
                  className="w-full flex items-center justify-between px-3 sm:px-4 py-2.5 sm:py-3 border border-border/60 bg-muted/10 hover:bg-muted/20 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  style={{
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                        <span
                      className="block size-5 sm:size-6 rounded-full shadow-sm ring-1 ring-border/40 shrink-0"
                      style={{ background: `hsl(${activeAccent?.tone ?? '221.2 83.2% 53.3%'})` }}
                    />
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                          <span className="text-xs sm:text-sm font-semibold truncate">{activeAccent?.label ?? t('settings.appearance.custom')}</span>
                          <span className="text-[10px] sm:text-xs text-muted-foreground truncate">{t('settings.appearance.clickToChangeAccent')}</span>
                      </div>
                    </div>
                  {isAccentDropdownOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground shrink-0 transition-transform" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground shrink-0 transition-transform" />
                  )}
                </button>
                {isAccentDropdownOpen && (
                  <div 
                    className="absolute top-full left-0 right-0 mt-2 p-3 sm:p-4 border border-border/60 bg-background shadow-lg z-50 max-h-[70vh] sm:max-h-[600px] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-200"
                    style={{
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div className="space-y-4 sm:space-y-6">
                          {getAccentGroups(t).map((group) => {
                        const groupAccents = group.accents
                          .map((value) => accentOptionsByValue[value])
                          .filter((option): option is (typeof accentOptions)[number] => Boolean(option))

                        if (groupAccents.length === 0) return null

                        return (
                          <div key={group.id} className="space-y-2 sm:space-y-3">
                            <div className="space-y-1">
                              <p className="text-xs sm:text-sm font-semibold">{group.label}</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">{group.description}</p>
                            </div>
                            <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                              {groupAccents.map((option) => (
                                <AppearanceOptionCard
                                  key={option.value}
                                  active={accent === option.value}
                                  leading={
                                    <span
                                      className="block size-7 rounded-full shadow-sm ring-1 ring-border/40"
                                      style={{ background: `hsl(${option.tone})` }}
                                    />
                                  }
                                  label={option.label}
                                  description={option.description}
                                  onSelect={() => {
                                    setAccent(option.value)
                                    setIsAccentDropdownOpen(false)
                                  }}
                                  preview={<div className="h-2 w-full rounded-full" style={{ background: option.gradient }} />}
                                />
                              ))}
                            </div>
                          </div>
                        )
                      })}
                      {customAccentOption && (
                        <div className="space-y-2 sm:space-y-3 pt-2 border-t border-border/60">
                          <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-semibold">{t('settings.appearance.custom')}</p>
                                <p className="text-[10px] sm:text-xs text-muted-foreground">{t('settings.appearance.createYourOwnAccent')}</p>
                          </div>
                          <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            <AppearanceOptionCard
                              key={customAccentOption.value}
                              active={accent === customAccentOption.value}
                              leading={
                                <span
                                  className="block size-7 rounded-full shadow-sm ring-1 ring-border/40"
                                  style={{ background: `hsl(${customAccentOption.tone})` }}
                                />
                              }
                              label={customAccentOption.label}
                              description={customAccentOption.description}
                              onSelect={() => {
                                setAccent('custom')
                                setIsAccentDropdownOpen(false)
                              }}
                              preview={<div className="h-2 w-full rounded-full" style={{ background: customAccentOption.gradient }} />}
                              footer={
                                <div className="space-y-2 sm:space-y-3" onClick={(event) => event.stopPropagation()}>
                                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                                    <label className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground">
                                          <span className="uppercase tracking-wide">{t('settings.appearance.light')}</span>
                                      <input
                                        type="color"
                                        value={customAccent.light}
                                        onChange={(event) => {
                                          setAccent('custom')
                                          setCustomAccentColor('light', event.target.value)
                                        }}
                                        className="h-7 w-7 sm:h-8 sm:w-8 cursor-pointer rounded border border-border bg-transparent"
                                            aria-label={t('settings.appearance.pickAccentColorLight')}
                                      />
                                    </label>
                                    <label className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground">
                                          <span className="uppercase tracking-wide">{t('settings.appearance.dark')}</span>
                                      <input
                                        type="color"
                                        value={customAccent.dark}
                                        onChange={(event) => {
                                          setAccent('custom')
                                          setCustomAccentColor('dark', event.target.value)
                                        }}
                                        className="h-7 w-7 sm:h-8 sm:w-8 cursor-pointer rounded border border-border bg-transparent"
                                            aria-label={t('settings.appearance.pickAccentColorDark')}
                                      />
                                    </label>
                                  </div>
                                </div>
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
          </div>
        </section>

        <Separator />

        <section className="space-y-3 sm:space-y-4">
              <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.surfacePalette')}</Label>
                <p className="text-xs sm:text-sm text-muted-foreground">
                      {t('settings.appearance.surfacePaletteDescription')}
                </p>
              </div>
              <div ref={surfaceDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsSurfaceDropdownOpen(!isSurfaceDropdownOpen)}
                  className="w-full flex items-center justify-between px-3 sm:px-4 py-2.5 sm:py-3 border border-border/60 bg-muted/10 hover:bg-muted/20 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  style={{
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <span
                      className="block size-5 sm:size-6 rounded-md shadow-sm ring-1 ring-border/40 shrink-0"
                      style={{ backgroundColor: activeSurface ? `hsl(${activeSurface.tone.background})` : 'hsl(var(--background))' }}
                    />
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                          <span className="text-xs sm:text-sm font-semibold truncate">{activeSurface?.label ?? t('settings.appearance.custom')}</span>
                          <span className="text-[10px] sm:text-xs text-muted-foreground truncate">{t('settings.appearance.clickToChangeSurface')}</span>
                    </div>
                  </div>
                  {isSurfaceDropdownOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground shrink-0 transition-transform" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground shrink-0 transition-transform" />
                  )}
                </button>
                {isSurfaceDropdownOpen && (
                  <div 
                    className="absolute top-full left-0 right-0 mt-2 p-3 sm:p-4 border border-border/60 bg-background shadow-lg z-50 max-h-[70vh] sm:max-h-[600px] overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-200"
                    style={{
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div className="space-y-4 sm:space-y-6">
                          {getSurfaceGroups(t).map((group) => {
                        const palettes = group.palettes
                          .map((value) => surfaceOptionsByValue[value])
                          .filter((option): option is (typeof surfaceOptions)[number] => Boolean(option))

                        if (palettes.length === 0) return null

                        return (
                          <div key={group.id} className="space-y-2 sm:space-y-3">
                            <div className="space-y-1">
                              <p className="text-xs sm:text-sm font-semibold">{group.label}</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">{group.description}</p>
                            </div>
                            <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                              {palettes.map((option) => (
                                <AppearanceOptionCard
                                  key={option.value}
                                  active={surface === option.value}
                                  leading={
                                    <span
                                      className="block size-7 rounded-md shadow-sm ring-1 ring-border/40"
                                      style={{ backgroundColor: `hsl(${option.tone.background})` }}
                                    />
                                  }
                                  label={option.label}
                                  description={option.description}
                                  onSelect={() => {
                                    setSurface(option.value)
                                    setIsSurfaceDropdownOpen(false)
                                  }}
                                  preview={
                                    <div className="grid grid-cols-4 gap-1">
                                      <span className="h-3 rounded-sm" style={{ backgroundColor: `hsl(${option.tone.background})` }} />
                                      <span className="h-3 rounded-sm" style={{ backgroundColor: `hsl(${option.tone.card})` }} />
                                      <span className="h-3 rounded-sm" style={{ backgroundColor: `hsl(${option.tone.muted})` }} />
                                      <span className="h-3 rounded-sm" style={{ backgroundColor: `hsl(${option.tone.secondary})` }} />
                                    </div>
                                  }
                                />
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

            <section className="space-y-3 sm:space-y-4">
              <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0 flex-1">
                      <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.interfaceShape')}</Label>
            <p className="text-xs sm:text-sm text-muted-foreground">
                        {t('settings.appearance.interfaceShapeDescription')}
            </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 sm:h-9 sm:w-9 shrink-0"
                  onClick={() => setRadius(DEFAULT_RADIUS)}
                  disabled={radiusIsDefault}
                      aria-label={t('settings.appearance.resetRadiusToDefault')}
                >
                  <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Button>
          </div>
          <div className="space-y-2 sm:space-y-3 rounded-lg border border-dashed p-3 sm:p-4">
                <div className="flex flex-1 items-center justify-between text-[10px] sm:text-xs text-muted-foreground">
                      <span className="truncate">{t('settings.appearance.sharper')}</span>
                      <span className="shrink-0 px-2">{Math.round(radius * 16)}px {t('settings.appearance.radius')}</span>
                      <span className="truncate">{t('settings.appearance.softer')}</span>
            </div>
            <Slider
              value={[radius]}
                  min={0}
                  max={2}
              step={0.05}
              onValueChange={(value) => setRadius(value[0] ?? radius)}
                      aria-label={t('settings.appearance.adjustGlobalBorderRadius')}
            />
          </div>
        </section>

        <section className="space-y-3 sm:space-y-4">
          <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.typographyScale')}</Label>
            <p className="text-xs sm:text-sm text-muted-foreground">
                      {t('settings.appearance.typographyScaleDescription')}
            </p>
          </div>
          <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 md:grid-cols-3">
                {typographyOptions.map((option) => (
                  <AppearanceOptionCard
                  key={option.value}
                    active={typography === option.value}
                    leading={<option.icon className="h-5 w-5" />}
                    label={option.label}
                    description={option.description}
                    onSelect={() => setTypography(option.value)}
                    preview={
                      <div className="space-y-2">
                            <div className="text-xs uppercase tracking-[0.08em] text-muted-foreground">{t('settings.appearance.sample')}</div>
                            <p className="text-sm font-medium">{t('settings.appearance.typographyAdaptsResponsively')}</p>
                      </div>
                    }
                  />
                ))}
              </div>
            </section>

                <Separator />

            <section className="space-y-3 sm:space-y-4">
              <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.contrastTitle')}</Label>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {t('settings.appearance.contrastDescription')}
                    </p>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2">
                    {contrastOptions.map((option) => (
                      <AppearanceOptionCard
                        key={option.value}
                        active={contrast === option.value}
                        leading={<option.icon className="h-5 w-5" />}
                        label={option.label}
                        description={option.description}
                        onSelect={() => setContrast(option.value)}
                      />
                    ))}
                  </div>
                </section>

                <Separator />

                <section className="space-y-3 sm:space-y-4">
                  <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.depthShadows')}</Label>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {t('settings.appearance.depthShadowsDescription')}
                    </p>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {depthOptions.map((option) => (
                      <AppearanceOptionCard
                        key={option.value}
                        active={depth === option.value}
                        leading={<option.icon className="h-5 w-5" />}
                        label={option.label}
                        description={option.description}
                        onSelect={() => setDepth(option.value)}
                      />
                    ))}
                  </div>
                </section>

                <Separator />

                <section className="space-y-3 sm:space-y-4">
                  <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.motionTitle')}</Label>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {t('settings.appearance.motionDescription')}
                    </p>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2">
                    {motionOptions.map((option) => (
                      <AppearanceOptionCard
                        key={option.value}
                        active={motion === option.value}
                        leading={<option.icon className="h-5 w-5" />}
                        label={option.label}
                        description={option.description}
                        onSelect={() => setMotion(option.value)}
                      />
                    ))}
                  </div>
                </section>

                <Separator />

                <section className="space-y-3 sm:space-y-4">
                  <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.themeBuilder')}</Label>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                      {t('settings.appearance.themeBuilderDescription')}
                </p>
              </div>

              <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
                <Card className="border-dashed">
                  <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
                        <CardTitle className="text-sm sm:text-base font-semibold">{t('settings.appearance.createTheme')}</CardTitle>
                    <CardDescription className="text-[10px] sm:text-xs">
                          {t('settings.appearance.createThemeDescription')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4 p-3 sm:p-4 pt-0">
                    <div className="space-y-2">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="flex-1 relative">
                          <Input
                            value={themeName}
                            onChange={(event) => setThemeName(event.target.value)}
                                placeholder={t('settings.appearance.myCustomTheme')}
                            maxLength={40}
                            className="h-9 sm:h-10 text-sm sm:flex-1 pr-10 sm:pr-12"
                          />
                          <div className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-[10px] sm:text-xs text-muted-foreground pointer-events-none">
                            {themeName.length}/40
                          </div>
                        </div>
                        <Button onClick={handleCreateTheme} className="h-9 sm:h-10 text-xs sm:text-sm sm:w-auto">
                          <CheckCircle2 className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              {t('settings.appearance.create')}
                        </Button>
                      </div>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-muted/10 p-2.5 sm:p-3 text-[10px] sm:text-xs">
                          <p className="font-medium text-foreground mb-1">{t('settings.appearance.currentSettings')}:</p>
                      <div className="space-y-0.5 sm:space-y-1 text-muted-foreground">
                            <p className="break-words">{t('settings.appearance.accent')}: {activeAccent?.label ?? t('settings.appearance.custom')}</p>
                            <p className="break-words">{t('settings.appearance.surface')}: {activeSurface?.label ?? t('settings.appearance.custom')}</p>
                            <p>{t('settings.appearance.radius')}: {Math.round(radius * 16)}px</p>
                            <p className="break-words">{t('settings.appearance.typography')}: {typographyLabel}</p>
                            <p className="break-words">{t('settings.appearance.contrastTitle')}: {contrastOptions.find(o => o.value === contrast)?.label ?? contrast}</p>
                            <p className="break-words">{t('settings.appearance.density')}: {densityLabel}</p>
                            <p className="break-words">{t('settings.appearance.depth')}: {depthOptions.find(o => o.value === depth)?.label ?? depth}</p>
                            <p className="break-words">{t('settings.appearance.motionTitle')}: {motionOptions.find(o => o.value === motion)?.label ?? motion}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-dashed">
                  <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
                        <CardTitle className="text-sm sm:text-base font-semibold">{t('settings.appearance.importExport')}</CardTitle>
                    <CardDescription className="text-[10px] sm:text-xs">
                          {t('settings.appearance.importExportDescription')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 sm:space-y-3 p-3 sm:p-4 pt-0">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button
                        variant="outline"
                        className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
                        onClick={() => setShowImportDialog(true)}
                      >
                        <Download className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            {t('settings.appearance.importJson')}
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
                        onClick={() => {
                          const themeConfig = {
                            accent,
                            surface,
                            radius,
                            typography,
                            contrast,
                            density,
                            depth,
                            motion,
                          }
                          const json = JSON.stringify(themeConfig, null, 2)
                          navigator.clipboard.writeText(json)
                          toast({
                                title: t('settings.appearance.themeExported'),
                                description: t('settings.appearance.themeExportedDescription'),
                          })
                        }}
                      >
                        <Copy className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            {t('settings.appearance.exportJson')}
                      </Button>
                      </div>
                    <Button
                      variant="outline"
                      className="w-full h-9 sm:h-10 text-xs sm:text-sm"
                      onClick={() => {
                        const cssVars = `--radius: ${radius * 16}px;
--accent: ${activeAccent?.tone ?? 'hsl(221.2 83.2% 53.3%)'};
--surface: ${activeSurface?.tone.background ?? 'hsl(0 0% 100%)'};`
                        navigator.clipboard.writeText(cssVars)
                        toast({
                              title: t('settings.appearance.cssCopied'),
                              description: t('settings.appearance.cssCopiedDescription'),
                        })
                      }}
                    >
                      <Copy className="mr-2 h-4 w-4" />
                          {t('settings.appearance.copyCssVariables')}
                    </Button>
                  </CardContent>
                </Card>
                    </div>
            </section>
              </CardContent>
            </Card>

            {customThemes.length > 0 && (
              <>
            <Separator />
            <section className="space-y-3 sm:space-y-4">
                <div>
                    <Label className="text-xs sm:text-sm font-semibold">{t('settings.appearance.themeGroups.yourThemes')}</Label>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                      {customThemes.length} {customThemes.length === 1 ? t('settings.appearance.themeGroups.theme') : t('settings.appearance.themeGroups.themes')}
                  </p>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {customThemes.map((theme) => {
                      const themeAccent = accentOptionsByValue[theme.accent]
                      const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
                      const themeSecondaryAccent = themeWithAccents.secondaryAccent ? accentOptionsByValue[themeWithAccents.secondaryAccent] : null
                      const themeTertiaryAccent = themeWithAccents.tertiaryAccent ? accentOptionsByValue[themeWithAccents.tertiaryAccent] : null
                      const themeSurface = surfaceOptionsByValue[theme.surface]
                      // Собираем все акцентные цвета для отображения
                      const allAccents = [themeAccent, themeSecondaryAccent, themeTertiaryAccent].filter(Boolean) as NonNullable<typeof themeAccent>[]
                      const isActive =
                        accent === theme.accent &&
                        (secondaryAccent ?? undefined) === (themeWithAccents.secondaryAccent ?? undefined) &&
                        (tertiaryAccent ?? undefined) === (themeWithAccents.tertiaryAccent ?? undefined) &&
                        surface === theme.surface &&
                        Math.abs(radius - theme.radius) < 0.01 &&
                        typography === theme.typography &&
                        contrast === theme.contrast &&
                        depth === theme.depth &&
                        motion === theme.motion

                      return (
                        <Card
                          key={theme.id}
                          className={cn(
                            'relative border transition-all hover:border-primary/60 flex flex-col h-full',
                            isActive && 'border-primary bg-primary/5 ring-1 ring-primary/40'
                          )}
                        >
                          <CardHeader className="pb-3 min-h-[3.5rem] shrink-0">
                            <div className="flex items-start justify-between gap-2 h-full">
                              <div className="flex-1 min-w-0 flex flex-col justify-center">
                                <CardTitle className="text-sm font-semibold">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="break-words min-w-0" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>{theme.name}</span>
              </div>
                                </CardTitle>
                              </div>
                              {isActive && <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />}
                            </div>
                          </CardHeader>
                          <CardContent className="flex-1 flex flex-col">
                            <div className="flex flex-col space-y-3 mt-auto">
                              <div 
                                className="border border-border/60 p-4 aspect-video relative overflow-hidden"
                                style={{ 
                                  borderRadius: `min(${theme.radius * 16}px, 24px)`,
                                  backgroundColor: themeSurface ? `hsl(${themeSurface.tone.background})` : 'hsl(var(--background))'
                                }}
                              >
                                <div 
                                  className="absolute inset-0 opacity-5"
                                  style={{
                                    background: allAccents.length > 0
                                      ? allAccents.length > 1
                                        ? `linear-gradient(135deg, ${allAccents.map((acc, i) => `hsl(${acc.tone}) ${(i / (allAccents.length - 1)) * 100}%`).join(', ')}, transparent 100%)`
                                        : `linear-gradient(135deg, hsl(${allAccents[0].tone}) 0%, transparent 100%)`
                                      : 'transparent'
                                  }}
                                />
                                
                                <div className="relative z-10 h-full flex flex-col gap-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      {/* Показываем все акцентные цвета */}
                                      <div className="flex items-center gap-0.5">
                                        {allAccents.map((acc, index) => (
                                          <div
                                            key={index}
                                            className={`rounded-full shrink-0 border-2 border-background ${index === 0 ? 'size-6' : index === 1 ? 'size-4' : 'size-3'}`}
                                            style={{
                                              backgroundColor: `hsl(${acc.tone})`,
                                              marginLeft: index > 0 ? '-8px' : '0',
                                              zIndex: allAccents.length - index,
                                            }}
                                          />
                                        ))}
                                      </div>
                                      <div className="flex flex-col gap-0.5 min-w-0">
                                        <div 
                                          className="text-xs font-semibold truncate"
                                          style={{
                                            color: themeSurface 
                                              ? `hsl(${themeSurface.tone.foreground || '220 13% 18%'})`
                                              : 'hsl(var(--foreground))'
                                          }}
                                        >
                                          Theme Preview
                                        </div>
                                        <div 
                                          className="text-[10px] truncate opacity-70"
                                          style={{
                                            color: themeSurface 
                                              ? `hsl(${themeSurface.tone.muted || '220 9% 46%'})`
                                              : 'hsl(var(--muted-foreground))'
                                          }}
                                        >
                                          {allAccents.map((acc) => acc.label).join(' + ') || theme.accent}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-0.5">
                                      {allAccents.map((acc, index) => (
                                        <div
                                          key={index}
                                          className="size-1.5 rounded-full shrink-0"
                                          style={{
                                            backgroundColor: `hsl(${acc.tone})`,
                                          }}
                                        />
                                      ))}
                                    </div>
                                  </div>

                                  <div 
                                    className="flex-1 p-2.5 border"
                                    style={{
                                      backgroundColor: themeSurface 
                                        ? `hsl(${themeSurface.tone.card})`
                                        : 'hsl(var(--card))',
                                      borderColor: themeSurface 
                                        ? `hsl(${themeSurface.tone.border || '220 13% 91%'})`
                                        : 'hsl(var(--border))',
                                      borderRadius: `min(${theme.radius * 8}px, 8px)`,
                                    }}
                                  >
                                    <div className="flex flex-col gap-1.5 h-full">
                                      <div className="flex items-center gap-1.5">
                                        <div 
                                          className="h-1.5 rounded-sm flex-1"
                                          style={{
                                            background: allAccents.length > 1
                                              ? `linear-gradient(90deg, ${allAccents.map((acc, i) => `hsl(${acc.tone}) ${(i / (allAccents.length - 1)) * 100}%`).join(', ')})`
                                              : `hsl(${allAccents[0]?.tone})`,
                                            opacity: 0.3,
                                          }}
                                        />
                                        <div 
                                          className="h-1.5 w-4 rounded-sm"
                                          style={{
                                            background: allAccents.length > 1
                                              ? `linear-gradient(90deg, ${allAccents.map((acc, i) => `hsl(${acc.tone}) ${(i / (allAccents.length - 1)) * 100}%`).join(', ')})`
                                              : `hsl(${allAccents[0]?.tone})`,
                                            opacity: 0.5,
                                          }}
                                        />
                                      </div>
                                      <div className="flex gap-1.5 flex-1">
                                        <div 
                                          className="flex-1 rounded-sm"
                                          style={{
                                            backgroundColor: themeSurface
                                              ? `hsl(${themeSurface.tone.muted})`
                                              : 'hsl(var(--muted))',
                                            opacity: 0.4,
                                          }}
                                        />
                                        <div className="flex flex-col gap-0.5 w-3">
                                          {allAccents.map((acc, index) => (
                                            <div
                                              key={index}
                                              className="h-1.5 rounded-sm flex-1"
                                              style={{
                                                backgroundColor: `hsl(${acc.tone})`,
                                                opacity: 0.2,
                                              }}
                                            />
                                          ))}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-0.5">
                                        {allAccents.map((acc, index) => (
                                          <div
                                            key={index}
                                            className="h-1.5 flex-1 rounded-full"
                                            style={{
                                              backgroundColor: `hsl(${acc.tone})`,
                                              opacity: 0.6,
                                            }}
                                          />
                                        ))}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 justify-between">
                                    <div className="flex items-center gap-1">
                                      {[1, 2, 3].map((i) => (
                                        <div
                                          key={i}
                                          className="size-1.5 rounded-full"
                                          style={{
                                            backgroundColor: themeSurface
                                              ? `hsl(${themeSurface.tone.secondary || themeSurface.tone.muted})`
                                              : 'hsl(var(--secondary))',
                                            opacity: 0.3 + (i * 0.1),
                                          }}
                                        />
                                      ))}
                                    </div>
                                    <div className="flex items-center gap-0.5">
                                      {allAccents.map((acc, index) => (
                                        <div
                                          key={index}
                                          className="h-2 flex-1 rounded-sm"
                                          style={{
                                            backgroundColor: `hsl(${acc.tone})`,
                                            opacity: 0.4,
                                          }}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>
                               <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                 <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                   {Math.round(theme.radius * 16)}px
                                 </Badge>
                                 <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                   {TYPOGRAPHY_SCALES[theme.typography]?.label ?? theme.typography}
                                 </Badge>
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                    {contrastOptions.find(o => o.value === theme.contrast)?.label ?? theme.contrast}
                                  </Badge>
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                    {depthOptions.find(o => o.value === theme.depth)?.label ?? theme.depth}
                                  </Badge>
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                    {motionOptions.find(o => o.value === theme.motion)?.label ?? theme.motion}
                                  </Badge>
                               </div>
                               <div className="flex items-center gap-1.5 sm:gap-2 pt-2 border-t border-border/60">
                                 <Button
                                   variant={isActive ? 'default' : 'outline'}
                                   size="sm"
                                   className="flex-1 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm min-w-0"
                                   onClick={() => handleApplyTheme(theme)}
                                 >
                                   {isActive ? (
                                     <>
                                       <Check className="mr-1.5 sm:mr-2 h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                       <span className="truncate">{t('settings.appearance.active')}</span>
                                     </>
                                   ) : (
                                     <>
                                       <Download className="mr-1.5 sm:mr-2 h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                       <span className="truncate">{t('settings.appearance.apply')}</span>
                                     </>
                                   )}
                                 </Button>
                                 {!theme.official && (
                                   <Button
                                     variant="ghost"
                                     size="icon"
                                     className="h-7 w-7 sm:h-8 sm:w-8 shrink-0"
                                     onClick={() => handleDeleteTheme(theme.id)}
                                   >
                                     <Trash2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                   </Button>
                                 )}
                               </div>
                             </div>
                           </CardContent>
                         </Card>
                       )
                     })}
                   </div>
                 </section>
                </>
              )}
          </TabsContent>

          <TabsContent value="themes" className="space-y-4 sm:space-y-6 mt-3 sm:mt-6">
            <section className="space-y-4 sm:space-y-6">
              {/* Search and Filters Button */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder={t('settings.appearance.searchThemes')}
                    value={themeSearchQuery}
                    onChange={(e) => setThemeSearchQuery(e.target.value)}
                    className="pl-9 pr-9"
                  />
                  {themeSearchQuery && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                      onClick={() => setThemeSearchQuery('')}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 shrink-0 gap-2"
                  onClick={() => setIsThemesGalleryOpen(true)}
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span className="hidden sm:inline">{t('settings.appearance.galleryView') || 'Gallery'}</span>
                </Button>
                <Button
                  variant={filtersOpen ? 'default' : 'outline'}
                  size="icon"
                  className="h-10 w-10 shrink-0 relative"
                  onClick={() => setFiltersOpen(!filtersOpen)}
                >
                  <Sliders className="h-4 w-4" />
                  {(themeFilters.typography || themeFilters.contrast || themeFilters.depth || themeFilters.motion || themeFilters.radius || themeFilters.group) && (
                    <Badge variant={filtersOpen ? 'secondary' : 'default'} className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-[9px] pointer-events-none">
                      {[
                        themeFilters.typography ? 1 : 0,
                        themeFilters.contrast ? 1 : 0,
                        themeFilters.depth ? 1 : 0,
                        themeFilters.motion ? 1 : 0,
                        themeFilters.radius ? 1 : 0,
                        themeFilters.group ? 1 : 0,
                      ].reduce((a, b) => a + b, 0)}
                    </Badge>
                  )}
                </Button>
              </div>

              {/* Filters Panel */}
              {filtersOpen && (
                <div className="space-y-4 pt-2 border-t border-border/40">
                  {(themeFilters.typography || themeFilters.contrast || themeFilters.depth || themeFilters.motion || themeFilters.radius || themeFilters.group) && (
                    <div className="flex justify-end pb-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          setRadiusInput('')
                          setThemeFilters({ typography: null, contrast: null, depth: null, motion: null, radius: null, group: null })
                        }}
                      >
                        {t('settings.appearance.clearFilters')}
                      </Button>
                    </div>
                  )}

                    {/* Typography */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">{t('settings.appearance.typography')}</Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {typographyOptions.map((option) => (
                          <Button
                            key={option.value}
                            variant={themeFilters.typography === option.value ? 'default' : 'outline'}
                            size="sm"
                            className="h-8 text-xs px-3"
                            onClick={() => setThemeFilters((prev) => ({ ...prev, typography: prev.typography === option.value ? null : option.value }))}
                          >
                            {option.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Contrast */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">{t('settings.appearance.contrastLabel')}</Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {contrastOptions.map((option) => (
                          <Button
                            key={option.value}
                            variant={themeFilters.contrast === option.value ? 'default' : 'outline'}
                            size="sm"
                            className="h-8 text-xs px-3"
                            onClick={() => setThemeFilters((prev) => ({ ...prev, contrast: prev.contrast === option.value ? null : option.value }))}
                          >
                            {option.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Depth */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">{t('settings.appearance.depth')}</Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {depthOptions.map((option) => (
                          <Button
                            key={option.value}
                            variant={themeFilters.depth === option.value ? 'default' : 'outline'}
                            size="sm"
                            className="h-8 text-xs px-3"
                            onClick={() => setThemeFilters((prev) => ({ ...prev, depth: prev.depth === option.value ? null : option.value }))}
                          >
                            {option.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Motion */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">{t('settings.appearance.motionLabel')}</Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {motionOptions.map((option) => (
                          <Button
                            key={option.value}
                            variant={themeFilters.motion === option.value ? 'default' : 'outline'}
                            size="sm"
                            className="h-8 text-xs px-3"
                            onClick={() => setThemeFilters((prev) => ({ ...prev, motion: prev.motion === option.value ? null : option.value }))}
                          >
                            {option.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Radius */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">{t('settings.appearance.radius')}</Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Input
                          type="number"
                          placeholder={t('settings.appearance.radius') + ' (px)'}
                          value={radiusInput}
                          onChange={(e) => {
                            const value = e.target.value.trim()
                            setRadiusInput(value)
                            if (value === '') {
                              setThemeFilters((prev) => ({ ...prev, radius: null }))
                            } else {
                              const numValue = parseInt(value, 10)
                              if (!isNaN(numValue) && numValue >= 0 && numValue <= 32) {
                                setThemeFilters((prev) => ({ ...prev, radius: numValue }))
                              } else {
                                setThemeFilters((prev) => ({ ...prev, radius: null }))
                              }
                            }
                          }}
                          onBlur={(e) => {
                            const value = e.target.value.trim()
                            if (value !== '') {
                              const numValue = parseInt(value, 10)
                              if (isNaN(numValue) || numValue < 0 || numValue > 32) {
                                setRadiusInput('')
                                setThemeFilters((prev) => ({ ...prev, radius: null }))
                              }
                            }
                          }}
                          className="h-8 w-32 text-sm"
                          min={0}
                          max={32}
                        />
                        {themeFilters.radius !== null && (
                          <Badge variant="secondary" className="h-8 px-3 text-xs">
                            {themeFilters.radius}px
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Group filter */}
                    {themeFilters.group && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">{t('settings.appearance.group')}</Label>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="gap-1.5 h-8 px-3 text-xs">
                            <span>
                              {themeFilters.group === 'custom'
                                ? t('settings.appearance.themeGroups.yourThemes')
                                : t(`settings.appearance.themeGroups.${themeFilters.group}`)}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-5 w-5 p-0 hover:bg-transparent -mr-1"
                              onClick={() => setThemeFilters((prev) => ({ ...prev, group: null }))}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </Badge>
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* Favorite Themes */}
              {!themeSearchQuery && !themeFilters.typography && !themeFilters.contrast && !themeFilters.depth && !themeFilters.motion && !themeFilters.radius && !themeFilters.group && favoriteThemeIds.size > 0 && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-primary fill-primary" />
                    <Label className="text-sm font-semibold">{t('settings.appearance.favoriteThemes')}</Label>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {allThemes
                      .filter((theme) => favoriteThemeIds.has(theme.id))
                      .map((theme) => {
                        const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
                        const isActive =
                          accent === theme.accent &&
                          secondaryAccent === themeWithAccents.secondaryAccent &&
                          tertiaryAccent === themeWithAccents.tertiaryAccent &&
                          surface === theme.surface &&
                          Math.abs(radius - theme.radius) < 0.01 &&
                          typography === theme.typography &&
                          contrast === theme.contrast &&
                          depth === theme.depth &&
                          motion === theme.motion

                        return renderThemeCard(
                          theme,
                          isActive,
                          () => handleApplyTheme(theme),
                          (e) => handleShowDescription(e, { name: theme.name, description: theme.description || '' })
                        )
                      })}
                  </div>
                </div>
              )}

              {/* Featured Themes */}
              {!themeSearchQuery && !themeFilters.typography && !themeFilters.contrast && !themeFilters.depth && !themeFilters.motion && !themeFilters.radius && !themeFilters.group && featuredThemes.length > 0 && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary fill-primary" />
                    <Label className="text-sm font-semibold">{t('settings.appearance.featuredThemes')}</Label>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {featuredThemes.map((theme) => {
                      const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
                      const isActive =
                        accent === theme.accent &&
                        (secondaryAccent ?? undefined) === (themeWithAccents.secondaryAccent ?? undefined) &&
                        (tertiaryAccent ?? undefined) === (themeWithAccents.tertiaryAccent ?? undefined) &&
                        surface === theme.surface &&
                        Math.abs(radius - theme.radius) < 0.01 &&
                        typography === theme.typography &&
                        contrast === theme.contrast &&
                        depth === theme.depth &&
                        motion === theme.motion

                      return renderThemeCard(
                        theme,
                        isActive,
                        () => handleApplyTheme(theme),
                        (e) => handleShowDescription(e, { name: theme.name, description: theme.description || '' })
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Main Groups */}
              {!themeSearchQuery && !themeFilters.group && (
                <>
                  {officialThemesGroups.basic.length > 0 && renderThemeGroup('basic', t('settings.appearance.themeGroups.basic'), officialThemesGroups.basic)}
                  {officialThemesGroups.games.length > 0 && renderThemeGroup('games', t('settings.appearance.themeGroups.games'), officialThemesGroups.games)}
                  {officialThemesGroups.anime && officialThemesGroups.anime.length > 0 && renderThemeGroup('anime', t('settings.appearance.themeGroups.anime'), officialThemesGroups.anime)}
                  {officialThemesGroups.horror && officialThemesGroups.horror.length > 0 && renderThemeGroup('horror', t('settings.appearance.themeGroups.horror'), officialThemesGroups.horror)}
                  {officialThemesGroups.cyberpunk && officialThemesGroups.cyberpunk.length > 0 && renderThemeGroup('cyberpunk', t('settings.appearance.themeGroups.cyberpunk'), officialThemesGroups.cyberpunk)}
                  {officialThemesGroups.programming && officialThemesGroups.programming.length > 0 && renderThemeGroup('programming', t('settings.appearance.themeGroups.programming'), officialThemesGroups.programming)}
                  {officialThemesGroups.extraordinary.length > 0 && renderThemeGroup('extraordinary', t('settings.appearance.themeGroups.extraordinary'), officialThemesGroups.extraordinary)}
                  {officialThemesGroups.nature && officialThemesGroups.nature.length > 0 && renderThemeGroup('nature', t('settings.appearance.themeGroups.nature'), officialThemesGroups.nature)}
                  {officialThemesGroups.corporate && officialThemesGroups.corporate.length > 0 && renderThemeGroup('corporate', t('settings.appearance.themeGroups.corporate'), officialThemesGroups.corporate)}
                  {officialThemesGroups.retro && officialThemesGroups.retro.length > 0 && renderThemeGroup('retro', t('settings.appearance.themeGroups.retro'), officialThemesGroups.retro)}
                  {officialThemesGroups.creative && officialThemesGroups.creative.length > 0 && renderThemeGroup('creative', t('settings.appearance.themeGroups.creative'), officialThemesGroups.creative)}
                  {officialThemesGroups.professional && officialThemesGroups.professional.length > 0 && renderThemeGroup('professional', t('settings.appearance.themeGroups.professional'), officialThemesGroups.professional)}
                  {officialThemesGroups.minimalist && officialThemesGroups.minimalist.length > 0 && renderThemeGroup('minimalist', t('settings.appearance.themeGroups.minimalist'), officialThemesGroups.minimalist)}
                  {officialThemesGroups.vibrant && officialThemesGroups.vibrant.length > 0 && renderThemeGroup('vibrant', t('settings.appearance.themeGroups.vibrant'), officialThemesGroups.vibrant)}
                  {officialThemesGroups.aesthetic && officialThemesGroups.aesthetic.length > 0 && renderThemeGroup('aesthetic', t('settings.appearance.themeGroups.aesthetic'), officialThemesGroups.aesthetic)}
                </>
              )}

              {/* Search Results */}
              {(themeSearchQuery || themeFilters.typography || themeFilters.contrast || themeFilters.depth || themeFilters.motion || themeFilters.radius || themeFilters.group) && (
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-semibold">
                      {t('settings.appearance.searchResults')} ({(() => {
                        let filtered = allThemes
                        if (themeSearchQuery) {
                          const query = themeSearchQuery.toLowerCase()
                          filtered = filtered.filter(
                            (t) =>
                              t.name.toLowerCase().includes(query) ||
                              (t.description && t.description.toLowerCase().includes(query))
                          )
                        }
                        filtered = applyThemeFilters(filtered)
                        return filtered.length
                      })()})
                    </Label>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(() => {
                      let filtered = allThemes
                      if (themeSearchQuery) {
                        const query = themeSearchQuery.toLowerCase()
                        filtered = filtered.filter(
                          (theme) =>
                            theme.name.toLowerCase().includes(query) ||
                            (theme.description && theme.description.toLowerCase().includes(query))
                        )
                      }
                      filtered = applyThemeFilters(filtered)
                      return filtered
                    })().map((theme) => {
                        const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
                        const isActive =
                          accent === theme.accent &&
                          secondaryAccent === themeWithAccents.secondaryAccent &&
                          tertiaryAccent === themeWithAccents.tertiaryAccent &&
                          surface === theme.surface &&
                          Math.abs(radius - theme.radius) < 0.01 &&
                          typography === theme.typography &&
                          contrast === theme.contrast &&
                          depth === theme.depth &&
                          motion === theme.motion

                        return renderThemeCard(
                          theme,
                          isActive,
                          () => handleApplyTheme(theme),
                          (e) => handleShowDescription(e, { name: theme.name, description: theme.description || '' })
                        )
                      })}
                  </div>
                </div>
              )}

              {/* Your Themes */}
              {customThemes.length > 0 && (
                <div className="space-y-4 pt-4 border-t">
                  <div>
                    <Label className="text-sm font-semibold">{t('settings.appearance.themeGroups.yourThemes')}</Label>
                    <p className="text-xs text-muted-foreground">
                      {customThemes.length} {customThemes.length === 1 ? t('settings.appearance.themeGroups.theme') : t('settings.appearance.themeGroups.themes')}
                    </p>
                  </div>
                  <div className="grid gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {customThemes.map((theme) => {
                      // const _themeAccent = accentOptionsByValue[theme.accent] // Unused, but may be needed in future
                      const themeWithAccents = theme as typeof theme & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
                      // const _themeSecondaryAccent = themeWithAccents.secondaryAccent ? accentOptionsByValue[themeWithAccents.secondaryAccent] : null // Unused, but may be needed in future
                      // const _themeTertiaryAccent = themeWithAccents.tertiaryAccent ? accentOptionsByValue[themeWithAccents.tertiaryAccent] : null // Unused, but may be needed in future
                      const isActive =
                        accent === theme.accent &&
                        (secondaryAccent ?? undefined) === (themeWithAccents.secondaryAccent ?? undefined) &&
                        (tertiaryAccent ?? undefined) === (themeWithAccents.tertiaryAccent ?? undefined) &&
                        surface === theme.surface &&
                        Math.abs(radius - theme.radius) < 0.01 &&
                        typography === theme.typography &&
                        contrast === theme.contrast &&
                        depth === theme.depth &&
                        motion === theme.motion

                      return renderThemeCard(
                        theme,
                        isActive,
                        () => handleApplyTheme(theme),
                        (e) => handleShowDescription(e, { name: theme.name, description: theme.description || '' })
                      )
                    })}
                  </div>
                </div>
              )}
            </section>
          </TabsContent>
        </Tabs>

        <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t('settings.appearance.importTheme')}</DialogTitle>
              <DialogDescription>
                {t('settings.appearance.importThemeDescription')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <textarea
                value={importValue}
                onChange={(event) => setImportValue(event.target.value)}
                placeholder='{\n  "accent": "indigo",\n  "surface": "daylight",\n  "radius": 0.5,\n  "typography": "default",\n  "contrast": "standard",\n  "density": 1,\n  "depth": "soft",\n  "motion": "default"\n}'
                className="min-h-[200px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm font-mono leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => {
                setImportValue('')
                setShowImportDialog(false)
              }}>
                Cancel
              </Button>
              <Button onClick={handleImportTheme}>
                <Download className="mr-2 h-4 w-4" />
                Import
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={themeDescriptionDialog.open} onOpenChange={(open) => setThemeDescriptionDialog({ open, theme: open ? themeDescriptionDialog.theme : null })}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{themeDescriptionDialog.theme?.name || t('settings.appearance.themeDescription')}</DialogTitle>
              <DialogDescription>
                {themeDescriptionDialog.theme?.description || t('settings.appearance.noDescriptionAvailable')}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={() => setThemeDescriptionDialog({ open: false, theme: null })}>
                {t('common.close')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Themes Gallery Modal */}
        <ThemesGallery
          open={isThemesGalleryOpen}
          onOpenChange={setIsThemesGalleryOpen}
          themes={allThemes.map((theme): ThemeData => ({
            id: theme.id,
            name: theme.name,
            description: theme.description,
            accent: theme.accent,
            secondaryAccent: (theme as { secondaryAccent?: AccentColor }).secondaryAccent,
            tertiaryAccent: (theme as { tertiaryAccent?: AccentColor }).tertiaryAccent,
            surface: theme.surface,
            radius: theme.radius,
            typography: theme.typography,
            contrast: theme.contrast,
            official: theme.official,
          }))}
          themeGroups={{
            basic: officialThemesGroups.basic.map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            games: officialThemesGroups.games.map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            anime: (officialThemesGroups.anime || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            horror: (officialThemesGroups.horror || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            cyberpunk: (officialThemesGroups.cyberpunk || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            programming: (officialThemesGroups.programming || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            extraordinary: officialThemesGroups.extraordinary.map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            nature: (officialThemesGroups.nature || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            corporate: (officialThemesGroups.corporate || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            retro: (officialThemesGroups.retro || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            creative: (officialThemesGroups.creative || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            professional: (officialThemesGroups.professional || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            minimalist: (officialThemesGroups.minimalist || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            vibrant: (officialThemesGroups.vibrant || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            aesthetic: (officialThemesGroups.aesthetic || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, official: t.official })),
            custom: customThemes.map((ct): ThemeData => ({ id: ct.id, name: ct.name, description: ct.description, accent: ct.accent, secondaryAccent: (ct as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (ct as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: ct.surface, official: false })),
          }}
          activeThemeId={allThemes.find(th => 
            th.accent === accent && 
            (th as { secondaryAccent?: AccentColor }).secondaryAccent === secondaryAccent && 
            (th as { tertiaryAccent?: AccentColor }).tertiaryAccent === tertiaryAccent &&
            th.surface === surface
          )?.id || null}
          onApplyTheme={(themeData) => {
            const fullTheme = allThemes.find(t => t.id === themeData.id)
            if (fullTheme) {
              applyTheme(fullTheme)
              toast({
                title: t('settings.appearance.themeApplied'),
                description: fullTheme.name,
              })
            }
          }}
          resolvedTheme={resolvedTheme}
          isMobile={isMobileView}
          favoriteThemeIds={favoriteThemeIds}
          onToggleFavorite={toggleFavoriteTheme}
        />
    </div>
  )
}
