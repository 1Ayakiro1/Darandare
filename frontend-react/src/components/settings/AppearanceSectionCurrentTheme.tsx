import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslation } from '@/hooks/useTranslation'
import { useThemeStore } from '@/stores/themeStore'
import { TYPOGRAPHY_SCALES } from '@/stores/themeStore'
import { ACCENT_COLOR_PRESETS } from '@/theme/accentPresets'
import { SURFACE_PRESETS } from '@/theme/surfacePresets'
import { Label } from '@/components/ui/label'
import { Palette, Sliders, Lock } from '@phosphor-icons/react'
import { useSubscription } from '@/hooks/useSubscription'
import { useCommunityBasePath } from '@/hooks/useRealm'

export interface AppearanceSectionCurrentThemeProps {
  activeThemeName: string
  onOpenGallery: () => void
  onOpenBuilder: () => void
}

export function AppearanceSectionCurrentTheme({
  activeThemeName,
  onOpenGallery,
  onOpenBuilder,
}: AppearanceSectionCurrentThemeProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isVoyager } = useSubscription()
  const communityBase = useCommunityBasePath()
  const {
    accent,
    secondaryAccent,
    tertiaryAccent,
    surface,
    radius,
    typography,
    contrast,
    density,
    depth,
    motion,
    resolvedTheme,
  } = useThemeStore((s) => ({
    accent: s.accent,
    secondaryAccent: s.secondaryAccent,
    tertiaryAccent: s.tertiaryAccent,
    surface: s.surface,
    radius: s.radius,
    typography: s.typography,
    contrast: s.contrast,
    density: s.density,
    depth: s.depth,
    motion: s.motion,
    resolvedTheme: s.resolvedTheme,
  }))

  const surfacePreset = SURFACE_PRESETS[surface as keyof typeof SURFACE_PRESETS]
  const tone = surfacePreset?.values?.[resolvedTheme]
  const previewBg = tone?.background ?? '0 0% 100%'
  const previewMuted = tone?.muted ?? '0 0% 90%'
  const accentTones = useMemo(() => {
    const primary = ACCENT_COLOR_PRESETS.find((p) => p.value === accent)?.values?.[resolvedTheme]?.primary
    const secondary = secondaryAccent ? ACCENT_COLOR_PRESETS.find((p) => p.value === secondaryAccent)?.values?.[resolvedTheme]?.primary : null
    const tertiary = tertiaryAccent ? ACCENT_COLOR_PRESETS.find((p) => p.value === tertiaryAccent)?.values?.[resolvedTheme]?.primary : null
    const arr = [primary, secondary, tertiary].filter(Boolean) as string[]
    return arr.length ? arr : ['221.2 83.2% 53.3%']
  }, [accent, secondaryAccent, tertiaryAccent, resolvedTheme])

  const activeAccentLabel = ACCENT_COLOR_PRESETS.find((p) => p.value === accent)?.label ?? t('settings.appearance.custom')
  const activeSurfaceLabel = surfacePreset?.label ?? t('settings.appearance.custom')

  return (
    <section className="space-y-3">
      <Label className="text-sm font-semibold">{t('settings.appearance.currentTheme') || 'Current Theme'}</Label>
      <div className="flex items-center gap-3 p-3 rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle">
        <div
          className="relative w-12 h-12 overflow-hidden shadow-sm shrink-0"
          style={{
            backgroundColor: `hsl(${previewBg})`,
            borderRadius: `${Math.max(4, radius * 8)}px`,
            border: `1px solid hsl(${previewMuted})`,
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                accentTones.length === 1
                  ? `hsl(${accentTones[0]})`
                  : `linear-gradient(128deg, ${accentTones.flatMap((hsl, i) => {
                      const a = (i * 100) / accentTones.length
                      const b = ((i + 1) * 100) / accentTones.length
                      return [`hsl(${hsl}) ${a}%`, `hsl(${hsl}) ${b}%`]
                    }).join(', ')})`,
            }}
          />
          <div className="absolute bottom-0.5 right-0.5 flex gap-0.5">
            {accentTones.slice(0, 3).map((hsl, i) => (
              <div key={i} className="rounded-full" style={{ width: 3, height: 3, backgroundColor: `hsl(${hsl})`, border: '1px solid rgba(255,255,255,0.3)' }} />
            ))}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{activeThemeName}</p>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <p className="text-xs text-muted-foreground truncate cursor-help">
                <span className="underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
                  {activeAccentLabel} · {activeSurfaceLabel}
                </span>
              </p>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="start" className="max-w-xs">
              <div className="space-y-1 text-xs">
                <div><strong>{t('settings.appearance.accent')}:</strong> {activeAccentLabel}</div>
                {secondaryAccent && <div><strong>{t('settings.appearance.secondaryAccent')}:</strong> {ACCENT_COLOR_PRESETS.find((p) => p.value === secondaryAccent)?.label ?? secondaryAccent}</div>}
                {tertiaryAccent && <div><strong>{t('settings.appearance.tertiaryAccent')}:</strong> {ACCENT_COLOR_PRESETS.find((p) => p.value === tertiaryAccent)?.label ?? tertiaryAccent}</div>}
                <div><strong>{t('settings.appearance.surface')}:</strong> {activeSurfaceLabel}</div>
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
        <div className="flex gap-2 shrink-0">
          {isVoyager ? (
            <>
              <Button variant="outline" size="sm" className="gap-1.5 h-8 bg-transparent" onClick={onOpenGallery}>
                <Palette className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('settings.appearance.browseThemes') || 'Browse'}</span>
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5 h-8 bg-transparent" onClick={onOpenBuilder}>
                <Sliders className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('settings.appearance.customize') || 'Edit'}</span>
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" className="gap-1.5 h-8 bg-transparent" onClick={() => navigate(`${communityBase}/pricing`)}>
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('settings.appearance.unlockWithVoyager') || 'Unlock with Voyager'}</span>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
