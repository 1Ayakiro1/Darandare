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
  Navigation,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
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
import { ThemeBuilderModal } from '@/components/settings/ThemeBuilderModal'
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
import { useBottomBarStore } from '@/stores/bottomBarStore'
import { BottomBarSettings } from '@/components/settings/BottomBarSettings'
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

function BottomBarToggle() {
  const { t } = useTranslation()
  const enabled = useBottomBarStore((state) => state.enabled)
  const setEnabled = useBottomBarStore((state) => state.setEnabled)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [isMobileView, setIsMobileView] = useState(false)

  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 1024)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  return (
    <>
      <div className="flex items-center gap-2 shrink-0">
        <Button
          variant={enabled ? 'default' : 'outline'}
          size="sm"
          onClick={() => setEnabled(!enabled)}
          className="min-w-[60px]"
        >
          {enabled ? t('common.on') : t('common.off')}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSettingsOpen(true)}
          className="h-9 w-9"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
      <BottomBarSettings
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        isMobile={isMobileView}
      />
    </>
  )
}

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
    activeThemeId,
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
    activeThemeId: state.activeThemeId,
  }))
  const { mode: viewMode, setMode: setViewMode } = useViewModeStore()
  
  // Themes Gallery state
  const [isThemesGalleryOpen, setIsThemesGalleryOpen] = useState(false)
  const [isThemeBuilderOpen, setIsThemeBuilderOpen] = useState(false)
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

  // Note: handleCreateTheme, handleDeleteTheme, handleImportTheme moved to ThemeBuilderModal
  // Keeping handleApplyTheme for ThemesGallery callback
  const _handleCreateTheme = () => {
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
      id: theme.id,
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
  }

  const _handleDeleteTheme = (themeId: string) => {
    const updated = customThemes.filter((t) => t.id !== themeId)
    setCustomThemes(updated)
    localStorage.setItem('aetheris-custom-themes', JSON.stringify(updated))
    toast({
      title: t('settings.appearance.themeDeleted'),
      description: t('settings.appearance.themeDeletedDescription'),
    })
  }

  const _handleImportTheme = () => {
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

  // Legacy render functions - kept for reference but no longer used (moved to ThemesGallery)
  const _renderThemeCard = (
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
  const _renderThemeGroup = (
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

            return _renderThemeCard(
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

  const _handleResetToDefault = () => {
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

  // Legacy preview items - kept for reference
  const _feedPreviewItems = [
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
  const _trendingPreviewItems = [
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

  const _customAccentOption = accentOptionsByValue['custom']

  // Get active theme info for current theme card
  const activeThemeData = useMemo(() => {
    return allThemes.find((theme) => theme.id === activeThemeId)
  }, [allThemes, activeThemeId])

  // Check if current settings match the active theme (detect unsaved changes)
  const hasUnsavedChanges = useMemo(() => {
    if (!activeThemeData) return true // No theme selected = custom
    
    // Compare current settings with active theme
    const themeWithAccents = activeThemeData as typeof activeThemeData & { secondaryAccent?: AccentColor; tertiaryAccent?: AccentColor }
    
    return (
      accent !== activeThemeData.accent ||
      secondaryAccent !== themeWithAccents.secondaryAccent ||
      tertiaryAccent !== themeWithAccents.tertiaryAccent ||
      surface !== activeThemeData.surface ||
      Math.abs(radius - activeThemeData.radius) > 0.01 ||
      typography !== activeThemeData.typography ||
      contrast !== activeThemeData.contrast ||
      Math.abs(density - activeThemeData.density) > 0.01 ||
      depth !== activeThemeData.depth ||
      motion !== activeThemeData.motion
    )
  }, [activeThemeData, accent, secondaryAccent, tertiaryAccent, surface, radius, typography, contrast, density, depth, motion])

  return (
    <div className="space-y-6">
      {/* Header */}
      <h2 className="text-lg font-semibold">{t('settings.appearance.title')}</h2>

      {/* Section 1: Theme Mode - Simplified */}
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('settings.appearance.themeMode')}</Label>
        <div className="flex gap-2">
          {themeModeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTheme(option.value)}
              className={cn(
                'flex-1 py-2 px-3 rounded-md border text-center transition-all text-xs font-medium flex items-center justify-center gap-1.5',
                theme === option.value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border/60 hover:bg-muted/40 hover:border-border'
              )}
            >
              <option.icon className="h-3.5 w-3.5" />
              {t(`settings.appearance.${option.value}`)}
            </button>
          ))}
        </div>
      </section>

      <Separator />

      {/* Section 2: Current Theme - Compact */}
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('settings.appearance.currentTheme') || 'Current Theme'}</Label>
        
        <div className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-muted/10">
          {/* Mini theme preview */}
          <div 
            className="relative w-12 h-12 overflow-hidden shadow-sm shrink-0"
            style={{ 
              backgroundColor: activeSurface ? `hsl(${activeSurface.tone.background})` : 'hsl(var(--background))',
              borderRadius: `${Math.max(4, radius * 8)}px`,
              border: `1px solid ${activeSurface ? `hsl(${activeSurface.tone.muted})` : 'hsl(var(--border))'}`,
            }}
          >
            {/* Diagonal gradient bands */}
            <div className="absolute inset-0">
              {(() => {
                const accents = [activeAccent?.tone, secondaryAccent ? ACCENT_COLOR_PRESETS.find(p => p.value === secondaryAccent)?.values?.[resolvedTheme]?.primary : null, tertiaryAccent ? ACCENT_COLOR_PRESETS.find(p => p.value === tertiaryAccent)?.values?.[resolvedTheme]?.primary : null].filter(Boolean) as string[]
                if (accents.length === 0) accents.push('221.2 83.2% 53.3%')
                return accents.map((hsl, i) => (
                  <div
                    key={i}
                    className="absolute"
                    style={{
                      background: `hsl(${hsl})`,
                      width: '150%',
                      height: `${100 / accents.length}%`,
                      top: `${(i * 100) / accents.length}%`,
                      left: '-25%',
                      transform: 'skewY(-12deg)',
                      transformOrigin: 'top left',
                      opacity: 0.85 - i * 0.15,
                    }}
                  />
                ))
              })()}
            </div>
            {/* Corner dots */}
            <div className="absolute bottom-1 right-1 flex gap-0.5">
              {(() => {
                const accents = [activeAccent?.tone, secondaryAccent ? ACCENT_COLOR_PRESETS.find(p => p.value === secondaryAccent)?.values?.[resolvedTheme]?.primary : null, tertiaryAccent ? ACCENT_COLOR_PRESETS.find(p => p.value === tertiaryAccent)?.values?.[resolvedTheme]?.primary : null].filter(Boolean) as string[]
                if (accents.length === 0) accents.push('221.2 83.2% 53.3%')
                return accents.slice(0, 3).map((hsl, i) => (
                  <div key={i} className="rounded-full" style={{ width: 4, height: 4, backgroundColor: `hsl(${hsl})`, border: '1px solid rgba(255,255,255,0.3)' }} />
                ))
              })()}
            </div>
          </div>
          
          {/* Theme name */}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">
              {hasUnsavedChanges 
                ? (t('settings.appearance.unsavedTheme') || 'Несохраненная тема')
                : (activeThemeData?.name || t('settings.appearance.customTheme') || 'Custom Theme')}
            </p>
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <p className="text-xs text-muted-foreground truncate cursor-help">
                  <span className="underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
                    {activeAccent?.label ?? t('settings.appearance.custom')} · {activeSurface?.label ?? t('settings.appearance.custom')}
                  </span>
                </p>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="start" className="max-w-xs">
                <div className="space-y-1 text-xs">
                  <div><strong>{t('settings.appearance.accent')}:</strong> {activeAccent?.label ?? accent}</div>
                  {secondaryAccent && (
                    <div><strong>{t('settings.appearance.secondaryAccent')}:</strong> {ACCENT_COLOR_PRESETS.find(p => p.value === secondaryAccent)?.label ?? secondaryAccent}</div>
                  )}
                  {tertiaryAccent && (
                    <div><strong>{t('settings.appearance.tertiaryAccent')}:</strong> {ACCENT_COLOR_PRESETS.find(p => p.value === tertiaryAccent)?.label ?? tertiaryAccent}</div>
                  )}
                  <div><strong>{t('settings.appearance.surface')}:</strong> {activeSurface?.label ?? surface}</div>
                  <div><strong>{t('settings.appearance.radius')}:</strong> {Math.round(radius * 16)}px</div>
                  <div><strong>{t('settings.appearance.typography')}:</strong> {TYPOGRAPHY_SCALES[typography]?.label ?? typography}</div>
                  <div><strong>{t('settings.appearance.contrastLabel')}:</strong> {t(`settings.appearance.contrast.${contrast}`) || contrast}</div>
                  <div><strong>{t('settings.appearance.density')}:</strong> {density === 1 ? t('settings.appearance.default') : `${density > 1 ? '+' : ''}${Math.round((density - 1) * 100)}%`}</div>
                  <div><strong>{t('settings.appearance.depthShadows')}:</strong> {t(`settings.appearance.depthOptions.${depth}`) || depth}</div>
                  <div><strong>{t('settings.appearance.motionTitle')}:</strong> {motion === 'default' ? t('settings.appearance.default') : (t(`settings.appearance.motion.${motion}`) || motion)}</div>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
          
          {/* Buttons */}
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" size="sm" className="gap-1.5 h-8 bg-transparent" onClick={() => setIsThemesGalleryOpen(true)}>
              <Palette className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('settings.appearance.browseThemes') || 'Browse'}</span>
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-8 bg-transparent" onClick={() => setIsThemeBuilderOpen(true)}>
              <Sliders className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('settings.appearance.customize') || 'Edit'}</span>
            </Button>
          </div>
        </div>
      </section>

      <Separator />

      {/* Section 3: Content Density - Simplified */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">
            {t('settings.appearance.contentDensity.title')} <span className="font-normal text-muted-foreground">({densityLabel})</span>
          </Label>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDensity(1)}
            disabled={densityIsDefault}
            aria-label={t('settings.appearance.contentDensity.resetLabel')}
            className="h-8 w-8"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
        <Slider
          value={[density]}
          min={0.85}
          max={1.15}
          step={0.05}
          onValueChange={(value) => setDensity(value[0] ?? density)}
          aria-label={t('settings.appearance.contentDensity.adjustLabel')}
        />
      </section>

      <Separator />

      {/* Mobile Navigation Bar */}
      <section className="lg:hidden space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Navigation className="h-4 w-4 text-muted-foreground" />
              {t('settings.appearance.bottomBar')}
            </Label>
          </div>
          <BottomBarToggle />
        </div>
      </section>

      {/* Theme Description Dialog - kept for compatibility */}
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
          depth: theme.depth,
          motion: theme.motion,
          official: theme.official,
        }))}
        themeGroups={{
          basic: officialThemesGroups.basic.map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          games: officialThemesGroups.games.map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          anime: (officialThemesGroups.anime || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          horror: (officialThemesGroups.horror || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          cyberpunk: (officialThemesGroups.cyberpunk || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          programming: (officialThemesGroups.programming || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          extraordinary: officialThemesGroups.extraordinary.map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          nature: (officialThemesGroups.nature || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          corporate: (officialThemesGroups.corporate || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          retro: (officialThemesGroups.retro || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          creative: (officialThemesGroups.creative || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          professional: (officialThemesGroups.professional || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          minimalist: (officialThemesGroups.minimalist || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          vibrant: (officialThemesGroups.vibrant || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          aesthetic: (officialThemesGroups.aesthetic || []).map((t): ThemeData => ({ id: t.id, name: t.name, description: t.description, accent: t.accent, secondaryAccent: (t as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (t as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: t.surface, radius: t.radius, typography: t.typography, contrast: t.contrast, depth: t.depth, motion: t.motion, official: t.official })),
          custom: customThemes.map((ct): ThemeData => ({ id: ct.id, name: ct.name, description: ct.description, accent: ct.accent, secondaryAccent: (ct as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (ct as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: ct.surface, radius: ct.radius, typography: ct.typography, contrast: ct.contrast, depth: ct.depth, motion: ct.motion, official: false })),
        }}
        activeThemeId={activeThemeId || null}
        onApplyTheme={(themeData) => {
          const fullTheme = allThemes.find(t => t.id === themeData.id)
          if (fullTheme) {
            applyTheme({ ...fullTheme, id: fullTheme.id })
          }
        }}
        resolvedTheme={resolvedTheme}
        isMobile={isMobileView}
        favoriteThemeIds={favoriteThemeIds}
        onToggleFavorite={toggleFavoriteTheme}
        customThemes={customThemes.map((ct): ThemeData => ({ id: ct.id, name: ct.name, description: ct.description, accent: ct.accent, secondaryAccent: (ct as { secondaryAccent?: AccentColor }).secondaryAccent, tertiaryAccent: (ct as { tertiaryAccent?: AccentColor }).tertiaryAccent, surface: ct.surface, radius: ct.radius, typography: ct.typography, contrast: ct.contrast, depth: ct.depth, motion: ct.motion, official: false }))}
        onDeleteCustomTheme={_handleDeleteTheme}
      />

      {/* Theme Builder Modal */}
      <ThemeBuilderModal
        open={isThemeBuilderOpen}
        onOpenChange={setIsThemeBuilderOpen}
        isMobile={isMobileView}
        customThemes={customThemes}
        onSaveTheme={(theme) => {
          const updated = [...customThemes, theme]
          setCustomThemes(updated)
          localStorage.setItem('aetheris-custom-themes', JSON.stringify(updated))
        }}
        onDeleteTheme={_handleDeleteTheme}
      />
    </div>
  )
}
