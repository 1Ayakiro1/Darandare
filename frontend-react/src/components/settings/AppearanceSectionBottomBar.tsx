import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useTranslation } from '@/hooks/useTranslation'
import { useBottomBarStore } from '@/stores/bottomBarStore'

export function AppearanceSectionBottomBar() {
  const { t } = useTranslation()
  const showLabels = useBottomBarStore((s) => s.showLabels)
  const setShowLabels = useBottomBarStore((s) => s.setShowLabels)

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <div className="grid gap-0.5">
          <Label htmlFor="bottom-bar-show-labels" className="text-sm font-semibold">
            {t('settings.appearance.bottomBarSettings.showLabels')}
          </Label>
          <span id="bottom-bar-show-labels-desc" className="text-xs text-muted-foreground">
            {t('settings.appearance.bottomBarSettings.showLabelsDesc')}
          </span>
        </div>
        <Switch
          id="bottom-bar-show-labels"
          checked={showLabels}
          onCheckedChange={setShowLabels}
          aria-describedby="bottom-bar-show-labels-desc"
        />
      </div>
    </section>
  )
}
