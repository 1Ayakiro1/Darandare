import { Label } from '@/components/ui/label'
import { PillsGroup } from '@/components/ui/pills-group'
import { useTranslation } from '@/hooks/useTranslation'
import { useThemeStore } from '@/stores/themeStore'
import { themeModeOptions } from '@/pages/settings/settingsConstants'

export function AppearanceSectionThemeMode() {
  const { t } = useTranslation()
  const theme = useThemeStore((s) => s.theme)
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)
  const setTheme = useThemeStore((s) => s.setTheme)

  return (
    <section className="space-y-3">
      <Label className="text-sm font-semibold">{t('settings.appearance.themeMode')}</Label>
      <PillsGroup
        key={resolvedTheme}
        layoutId="theme-mode-pill"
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
  )
}
