import { memo } from 'react'
import { Info, Star, Download, Check, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AccentColor, SurfaceStyle, TypographyScale, ContrastMode } from '@/types/theme'
import { ACCENT_COLOR_PRESETS } from '@/theme/accentPresets'
import { SURFACE_PRESETS } from '@/theme/surfacePresets'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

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
  resolvedTheme: 'light' | 'dark'
  t?: (key: string) => string
}

function getAccentHsl(accentId: AccentColor, resolvedTheme: 'light' | 'dark'): string {
  const preset = ACCENT_COLOR_PRESETS.find((p) => p.value === accentId)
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

        {/* Preview area - beautiful gradient design */}
        <button
          type="button"
          onClick={onSelect}
          className="relative h-16 sm:h-20 w-full cursor-pointer overflow-hidden"
          style={{ backgroundColor: `hsl(${surfaceColors.background})` }}
        >
          {/* Diagonal gradient bands */}
          <div className="absolute inset-0">
            {accents.map((hsl, i) => (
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
            ))}
          </div>

          {/* Subtle noise/texture overlay */}
          <div 
            className="absolute inset-0 opacity-30"
            style={{
              background: `radial-gradient(circle at 30% 70%, hsl(${surfaceColors.card}) 0%, transparent 50%)`,
            }}
          />

          {/* Corner accent dots */}
          <div className="absolute bottom-2 right-2 flex items-center gap-1">
            {accents.slice(0, 3).map((hsl, i) => {
              const dotRadius = theme.radius != null 
                ? `${Math.max(2, theme.radius * 4)}px` 
                : '4px'
              return (
                <div
                  key={i}
                  className="shadow-sm"
                  style={{
                    width: 6,
                    height: 6,
                    backgroundColor: `hsl(${hsl})`,
                    border: '1px solid rgba(255,255,255,0.3)',
                    borderRadius: dotRadius,
                  }}
                />
              )
            })}
          </div>

          {/* Card preview element */}
          <div 
            className="absolute bottom-2 left-2 w-10 h-6 shadow-sm flex flex-col gap-0.5 p-1"
            style={{ 
              backgroundColor: `hsl(${surfaceColors.card})`,
              border: `1px solid hsl(${surfaceColors.muted} / 0.5)`,
              borderRadius: '3px', // Subtle rounding for better appearance
            }}
          >
            <div 
              className="h-1 w-3/4"
              style={{ 
                backgroundColor: `hsl(${accents[0]})`,
                borderRadius: '2px', // Subtle rounding
              }}
            />
            <div 
              className="h-0.5 w-1/2 opacity-50"
              style={{ 
                backgroundColor: `hsl(${surfaceColors.foreground})`,
                borderRadius: '2px', // Subtle rounding
              }}
            />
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
              <Trash2 className="h-3 w-3" />
            </Button>
          ) : (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  style={{ color: `hsl(${surfaceColors.foreground} / 0.6)` }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Info className="h-3 w-3" />
                </Button>
              </PopoverTrigger>
              <PopoverContent 
                side="top" 
                align="start"
                collisionPadding={8}
                className="max-w-[200px] p-2"
              >
                <p className="text-xs">
                  {theme.description || t('settings.appearance.noDescription') || 'No description available'}
                </p>
              </PopoverContent>
            </Popover>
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
