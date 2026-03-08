import { memo } from 'react'
import { Info, Star, Download, Check, Trash } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import type { AccentColor, SurfaceStyle, TypographyScale, ContrastMode, DepthStyle, MotionPreference } from '@/types/theme'
import { ACCENT_COLOR_PRESETS } from '@/theme/accentPresets'
import { SURFACE_PRESETS } from '@/theme/surfacePresets'
import { Button } from '@/components/ui/button'

export interface ThemeData {
  id: string
  name: string
  description?: string
  accent: AccentColor
  secondaryAccent?: AccentColor
  tertiaryAccent?: AccentColor
  surface?: SurfaceStyle
  radius?: number
  typography?: TypographyScale
  contrast?: ContrastMode
  depth?: DepthStyle
  motion?: MotionPreference
  official?: boolean
}

export interface CompactThemeCardProps {
  theme: ThemeData
  active: boolean
  onSelect: () => void
  onApply?: () => void
  isFavorite?: boolean
  onToggleFavorite?: () => void
  onDelete?: () => void
  /** Shared info handler — replaces per-card Popover (238 Radix instances → 0) */
  onInfoClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  resolvedTheme: 'light' | 'dark'
  t?: (key: string) => string
}

// O(1) accent lookup via Map — replaces O(n) Array.find called ~714 times per render
const ACCENT_MAP = new Map(ACCENT_COLOR_PRESETS.map((p) => [p.value, p]))

function getAccentHsl(accentId: AccentColor, resolvedTheme: 'light' | 'dark'): string {
  const preset = ACCENT_MAP.get(accentId)
  if (!preset) return '220 90% 56%'
  return preset.values[resolvedTheme].primary
}

function getSurfaceColors(surfaceId: SurfaceStyle | undefined, resolvedTheme: 'light' | 'dark') {
  const preset = surfaceId ? SURFACE_PRESETS[surfaceId] : SURFACE_PRESETS['default']
  if (!preset) {
    return {
      background: resolvedTheme === 'dark' ? '222 30% 12%' : '0 0% 100%',
      card: resolvedTheme === 'dark' ? '222 25% 16%' : '0 0% 100%',
      foreground: resolvedTheme === 'dark' ? '210 40% 98%' : '222 35% 12%',
      muted: resolvedTheme === 'dark' ? '220 15% 25%' : '220 15% 92%',
    }
  }
  const values = preset.values[resolvedTheme]
  return {
    background: values.background,
    card: values.card,
    foreground: values.foreground,
    muted: values.muted,
  }
}

/**
 * Compact theme card with full functionality.
 */
export const CompactThemeCard = memo(function CompactThemeCard({
  theme,
  active,
  onSelect,
  onApply,
  isFavorite,
  onToggleFavorite,
  onDelete,
  onInfoClick,
  resolvedTheme,
  t = (key) => key,
}: CompactThemeCardProps) {
  const surfaceColors = getSurfaceColors(theme.surface, resolvedTheme)
  
  // Get all accent colors
  const accents = [theme.accent, theme.secondaryAccent, theme.tertiaryAccent]
    .filter((a): a is AccentColor => !!a)
    .map((a) => getAccentHsl(a, resolvedTheme))

  const borderRadius = theme.radius != null 
    ? `${Math.max(6, theme.radius * 10)}px` 
    : '10px'

  return (
      <div
        className={cn(
          'relative flex flex-col overflow-hidden',
          active && 'shadow-md'
        )}
        style={{ 
          borderRadius,
          border: active 
            ? `2px solid hsl(${accents[0]})` 
            : `1px solid hsl(${surfaceColors.muted})`,
        }}
      >
        {/* Header - same color as footer */}
        <div 
          className="px-2.5 py-1.5"
          style={{ 
            backgroundColor: `hsl(${surfaceColors.card})`,
          }}
        >
          <h4 
            className="text-[11px] sm:text-xs font-semibold truncate"
            style={{ color: `hsl(${surfaceColors.foreground})` }}
          >
            {theme.name}
          </h4>
        </div>

        {/* Миниатюра — полоски без швов + виньетка и точки */}
        <button
          type="button"
          onClick={onSelect}
          className="relative h-16 sm:h-20 w-full cursor-pointer overflow-hidden"
          style={{ backgroundColor: `hsl(${surfaceColors.background})` }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                accents.length === 1
                  ? `hsl(${accents[0]})`
                  : `linear-gradient(128deg, ${accents.flatMap((hsl, i) => {
                      const a = (i * 100) / accents.length
                      const b = ((i + 1) * 100) / accents.length
                      return [`hsl(${hsl}) ${a}%`, `hsl(${hsl}) ${b}%`]
                    }).join(', ')})`,
            }}
          />
          {/* Виньетка по краям */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse 75% 65% at 50% 50%, transparent 45%, hsl(0 0% 0% / 0.18) 100%)',
            }}
          />
          {/* Мини-карточка слева внизу */}
          <div
            className="absolute bottom-2 left-2 w-10 h-6 shadow-sm flex flex-col gap-0.5 p-1"
            style={{
              backgroundColor: `hsl(${surfaceColors.card})`,
              border: `1px solid hsl(${surfaceColors.muted} / 0.5)`,
              borderRadius: theme.radius != null ? `${Math.max(3, theme.radius * 4)}px` : '4px',
            }}
          >
            <div
              className="h-1 w-3/4 rounded-sm"
              style={{ backgroundColor: `hsl(${accents[0]})` }}
            />
            {accents.length > 1 && (
              <div
                className="h-0.5 w-2/3 rounded-sm opacity-80"
                style={{ backgroundColor: `hsl(${accents[1]})` }}
              />
            )}
            <div
              className="h-0.5 w-1/2 rounded-sm opacity-50"
              style={{ backgroundColor: `hsl(${surfaceColors.foreground})` }}
            />
          </div>
          {/* Точки акцентов в углу */}
          <div className="absolute bottom-2 right-2 flex items-center gap-1">
            {accents.slice(0, 3).map((hsl, i) => (
              <div
                key={i}
                className="shadow-sm border border-white/25 rounded-full"
                style={{
                  width: 6,
                  height: 6,
                  backgroundColor: `hsl(${hsl})`,
                }}
              />
            ))}
          </div>
        </button>

        {/* Footer with actions - same color as header */}
        <div 
          className="flex items-center gap-0.5 px-1.5 py-1.5"
          style={{ backgroundColor: `hsl(${surfaceColors.card})` }}
        >
          {/* Info button with popover (click to show) */}
          {/* Info/Delete button */}
          {onDelete ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0"
              style={{ color: `hsl(${surfaceColors.foreground} / 0.6)` }}
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
            >
              <Trash size={12} />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0"
              style={{ color: `hsl(${surfaceColors.foreground} / 0.6)` }}
              onClick={(e) => {
                e.stopPropagation()
                onInfoClick?.(e)
              }}
            >
              <Info className="h-3 w-3" />
            </Button>
          )}

          {/* Favorite button */}
          {onToggleFavorite && (
            <Button
              variant="ghost"
              size="icon"
              className={cn('h-6 w-6 shrink-0')}
              style={{ 
                color: isFavorite ? '#eab308' : `hsl(${surfaceColors.foreground} / 0.6)` 
              }}
              onClick={(e) => {
                e.stopPropagation()
                onToggleFavorite()
              }}
            >
              <Star className={cn('h-3 w-3', isFavorite && 'fill-current')} />
            </Button>
          )}

          {/* Apply button */}
          <button
            type="button"
            className={cn(
              "h-6 flex-1 min-w-0 text-[10px] sm:text-xs px-2 rounded-md",
              "flex items-center justify-center gap-1",
              active && "font-medium"
            )}
            style={{ 
              color: active ? `hsl(${accents[0]})` : `hsl(${surfaceColors.foreground})`,
              backgroundColor: active ? `hsl(${accents[0]} / 0.15)` : `hsl(${surfaceColors.muted} / 0.3)`,
            }}
            onClick={(e) => {
              e.stopPropagation()
              onApply?.()
            }}
          >
            {active ? (
              <>
                <Check className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">{t('settings.appearance.active') || 'Active'}</span>
              </>
            ) : (
              <>
                <Download className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">{t('settings.appearance.apply') || 'Apply'}</span>
              </>
            )}
          </button>
        </div>
      </div>
  )
}, (prevProps, nextProps) => {
  // Custom comparison - only re-render if these specific props change
  return (
    prevProps.theme.id === nextProps.theme.id &&
    prevProps.active === nextProps.active &&
    prevProps.isFavorite === nextProps.isFavorite &&
    prevProps.resolvedTheme === nextProps.resolvedTheme
  )
})
