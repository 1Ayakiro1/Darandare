import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { useTranslation } from '@/hooks/useTranslation'
import { useThemeStore } from '@/stores/themeStore'
import { ArrowCounterClockwise } from '@phosphor-icons/react'

export function AppearanceSectionDensity() {
  const { t } = useTranslation()
  const density = useThemeStore((s) => s.density)
  const setDensity = useThemeStore((s) => s.setDensity)

  const densityIsDefault = Math.abs(density - 1) < 0.001
  const densityPercent = Math.round((density - 1) * 100)
  const densityLabel =
    densityPercent === 0
      ? t('settings.appearance.standardSpacing')
      : densityPercent > 0
        ? `${t('settings.appearance.expandedBy')} ${densityPercent}%`
        : `${t('settings.appearance.condensedBy')} ${Math.abs(densityPercent)}%`

  return (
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
          <ArrowCounterClockwise size={14} />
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
  )
}
