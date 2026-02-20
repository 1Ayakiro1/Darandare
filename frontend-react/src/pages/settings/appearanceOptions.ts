/**
 * Appearance options and option groups for AppearanceSettings and ThemeBuilderModal.
 * Centralizes getAccentGroups, getSurfaceGroups, typographyOptions, contrastOptions, motionOptions, depthOptions, viewModeOptions.
 */
import type { LucideIcon } from 'lucide-react'
import { Rows, LayoutGrid, Monitor, Smartphone, Eye, AlertTriangle, RefreshCw, EyeOff, Shield, ShieldCheck, Crown } from 'lucide-react'
import type { AccentColor, SurfaceStyle, TypographyScale, ContrastMode, MotionPreference, DepthStyle } from '@/types/theme'
import { TYPOGRAPHY_SCALES } from '@/stores/themeStore'

export function getAccentGroups(t: (key: string) => string): Array<{ id: string; label: string; description: string; accents: AccentColor[] }> {
  return [
    { id: 'vivid', label: t('settings.appearance.accentGroups.vivid.label') || 'Vivid energy', description: t('settings.appearance.accentGroups.vivid.description') || 'High-contrast tones that stand out in busy layouts.', accents: ['red', 'crimson', 'ruby', 'scarlet', 'cherry', 'burgundy', 'wine', 'maroon', 'vermillion', 'magenta', 'fuchsia', 'violet', 'indigo', 'cobalt', 'azure'] },
    { id: 'botanical', label: t('settings.appearance.accentGroups.botanical.label') || 'Fresh & botanical', description: t('settings.appearance.accentGroups.botanical.description') || 'Nature-inspired greens and blues suited to calm products.', accents: ['cyan', 'turquoise', 'seafoam', 'teal', 'emerald', 'mint', 'green', 'forest', 'sage', 'olive', 'chartreuse', 'jade', 'moss-green', 'aqua', 'cerulean', 'sapphire'] },
    { id: 'warm', label: t('settings.appearance.accentGroups.warm.label') || 'Warm & welcoming', description: t('settings.appearance.accentGroups.warm.description') || 'Sunset oranges and blush tones for storytelling moments.', accents: ['rose', 'peach', 'coral', 'sunset', 'brown', 'bronze', 'amber', 'saffron', 'gold', 'salmon', 'honey', 'butter', 'canary', 'lemon', 'tangerine', 'apricot', 'copper', 'rust', 'khaki', 'tan', 'beige', 'vanilla', 'champagne'] },
    { id: 'cool', label: t('settings.appearance.accentGroups.cool.label') || 'Cool & calm', description: t('settings.appearance.accentGroups.cool.description') || 'Serene blues and purples for peaceful interfaces.', accents: ['orchid', 'plum', 'lavender', 'purple', 'navy', 'blue', 'ocean', 'sky', 'cerulean', 'sapphire', 'royal', 'periwinkle', 'amethyst', 'mauve', 'lilac', 'wisteria', 'aqua'] },
    { id: 'muted', label: t('settings.appearance.accentGroups.muted.label') || 'Sophisticated neutrals', description: t('settings.appearance.accentGroups.muted.description') || 'Soft plums and greys that stay out of the way.', accents: ['pure', 'silver', 'mono', 'graphite', 'platinum', 'titanium', 'steel', 'iron', 'chrome', 'nickel', 'pewter', 'brass', 'aluminum'] },
    { id: 'playful', label: t('settings.appearance.accentGroups.playful.label') || 'Playful & vibrant', description: t('settings.appearance.accentGroups.playful.description') || 'Bright, fun colors for energetic and creative spaces.', accents: ['pink', 'lime', 'yellow', 'orange', 'neon-pink', 'neon-green', 'neon-blue', 'neon-yellow', 'neon-cyan', 'neon-orange', 'neon-purple', 'pastel-pink', 'pastel-blue', 'pastel-green', 'pastel-yellow', 'pastel-purple', 'pastel-orange'] },
  ]
}

export function getSurfaceGroups(t: (key: string) => string): Array<{ id: string; label: string; description: string; palettes: SurfaceStyle[] }> {
  return [
    { id: 'luminous', label: t('settings.appearance.surfaceGroups.luminous.label') || 'Bright & airy', description: t('settings.appearance.surfaceGroups.luminous.description') || 'High-key canvases for daylight dashboards and editorial homes.', palettes: ['snow', 'ivory', 'cream', 'daylight', 'geometrydash', 'glacier', 'zenith', 'harbor', 'lumen', 'pearl', 'cloud', 'moonlight', 'luxury', 'tropical', 'marble', 'granite', 'quartz', 'crystal', 'diamond', 'opal', 'starlight', 'firelight', 'candlelight'] },
    { id: 'earthy', label: t('settings.appearance.surfaceGroups.earthy.label') || 'Warm & grounded', description: t('settings.appearance.surfaceGroups.earthy.description') || 'Organic neutrals that pair well with writing-led experiences.', palettes: ['canyon', 'terracotta', 'csgo', 'ember', 'terraria', 'sunset', 'sand', 'minecraft', 'moss', 'wood', 'oak', 'mahogany', 'cherrywood', 'maple', 'desert', 'valley', 'meadow', 'garden'] },
    { id: 'expressive', label: t('settings.appearance.surfaceGroups.expressive.label') || 'Soft & expressive', description: t('settings.appearance.surfaceGroups.expressive.description') || 'Gradient-ready palettes with gentle colour cast for calm products.', palettes: ['aurora', 'mist', 'fog', 'smoke', 'nebula', 'twilight', 'cyberpunk', 'solstice', 'neon', 'laser', 'plasma', 'hologram', 'matrix', 'cyber', 'retro', 'vintage'] },
    { id: 'neutral', label: t('settings.appearance.surfaceGroups.neutral.label') || 'Neutral greys', description: t('settings.appearance.surfaceGroups.neutral.description') || 'Versatile grey tones for balanced, professional interfaces.', palettes: ['default', 'ash', 'slate', 'charcoal', 'stone', 'city', 'urban', 'library', 'museum', 'gallery', 'studio'] },
    { id: 'deep', label: t('settings.appearance.surfaceGroups.deep.label') || 'Deep focus', description: t('settings.appearance.surfaceGroups.deep.description') || 'Immersive dark surfaces for reading in low light.', palettes: ['midnight', 'obsidian', 'noir', 'dota', 'onyx', 'shadow', 'storm', 'abyss', 'deep', 'pitch', 'coal', 'jet', 'carbon', 'void', 'nightfall', 'inkwell', 'eclipse', 'cosmos', 'fnaf-dark', 'outlast-horror', 'phasmophobia-eerie'] },
    { id: 'nature', label: t('settings.appearance.surfaceGroups.nature.label') || 'Nature & landscapes', description: t('settings.appearance.surfaceGroups.nature.description') || 'Natural environments and landscapes.', palettes: ['arctic', 'jungle', 'lake', 'river', 'beach', 'mountain', 'garden'] },
    { id: 'premium', label: t('settings.appearance.surfaceGroups.premium.label') || 'Premium & elegant', description: t('settings.appearance.surfaceGroups.premium.description') || 'Luxurious and sophisticated surfaces.', palettes: ['premium', 'royal', 'elegant', 'sophisticated', 'velvet', 'silk', 'leather'] },
    { id: 'gaming', label: t('settings.appearance.surfaceGroups.gaming.label') || 'Gaming & anime', description: t('settings.appearance.surfaceGroups.gaming.description') || 'Gaming and anime-inspired surfaces.', palettes: ['jujutsu-kaisen', 'one-piece-joy', '90s-muted', 'programming-terminal'] },
  ]
}

export function viewModeOptions(t: (key: string) => string): Array<{ value: 'default' | 'square'; label: string; description: string; icon: typeof Rows }> {
  return [
    { value: 'default', label: t('settings.appearance.standardCards') || 'Standard cards', description: t('settings.appearance.standardCardsDescription') || 'Balanced layout with imagery', icon: Rows },
    { value: 'square', label: t('settings.appearance.gridView') || 'Grid view', description: t('settings.appearance.gridViewDescription') || 'Visual tiles for inspiration', icon: LayoutGrid },
  ]
}

export function typographyOptions(t: (key: string) => string): Array<{ value: TypographyScale; label: string; description: string; icon: LucideIcon }> {
  return [
    { value: 'default' as TypographyScale, label: t('settings.appearance.typographyScales.default.label') || TYPOGRAPHY_SCALES.default.label, description: t('settings.appearance.typographyScales.default.description') || TYPOGRAPHY_SCALES.default.description, icon: Rows },
    { value: 'comfortable' as TypographyScale, label: t('settings.appearance.typographyScales.comfortable.label') || TYPOGRAPHY_SCALES.comfortable.label, description: t('settings.appearance.typographyScales.comfortable.description') || TYPOGRAPHY_SCALES.comfortable.description, icon: Monitor },
    { value: 'compact' as TypographyScale, label: t('settings.appearance.typographyScales.compact.label') || TYPOGRAPHY_SCALES.compact.label, description: t('settings.appearance.typographyScales.compact.description') || TYPOGRAPHY_SCALES.compact.description, icon: Smartphone },
  ]
}

export function contrastOptions(t: (key: string) => string): Array<{ value: ContrastMode; label: string; description: string; icon: LucideIcon }> {
  return [
    { value: 'standard' as ContrastMode, label: t('settings.appearance.contrast.standard'), description: t('settings.appearance.contrast.standardDescription'), icon: Eye },
    { value: 'bold' as ContrastMode, label: t('settings.appearance.contrast.bold'), description: t('settings.appearance.contrast.boldDescription'), icon: AlertTriangle },
  ]
}

export function motionOptions(t: (key: string) => string): Array<{ value: MotionPreference; label: string; description: string; icon: LucideIcon }> {
  return [
    { value: 'default' as MotionPreference, label: t('settings.appearance.motion.animated'), description: t('settings.appearance.motion.animatedDescription'), icon: RefreshCw },
    { value: 'reduced' as MotionPreference, label: t('settings.appearance.motion.reduced'), description: t('settings.appearance.motion.reducedDescription'), icon: EyeOff },
  ]
}

export function depthOptions(t: (key: string) => string): Array<{ value: DepthStyle; label: string; description: string; icon: LucideIcon }> {
  return [
    { value: 'flat' as DepthStyle, label: t('settings.appearance.depthOptions.flat'), description: t('settings.appearance.depthOptions.flatDescription'), icon: Shield },
    { value: 'soft' as DepthStyle, label: t('settings.appearance.depthOptions.soft'), description: t('settings.appearance.depthOptions.softDescription'), icon: ShieldCheck },
    { value: 'elevated' as DepthStyle, label: t('settings.appearance.depthOptions.elevated'), description: t('settings.appearance.depthOptions.elevatedDescription'), icon: Crown },
  ]
}
