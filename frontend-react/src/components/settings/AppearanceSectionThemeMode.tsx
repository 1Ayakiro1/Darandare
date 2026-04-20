import { useNavigate } from 'react-router'
import { Label } from '@/components/ui/label'
import { PillsGroup } from '@/components/ui/pills-group'
import { Button } from '@/components/ui/button'
import { useTranslation } from '@/hooks/useTranslation'
import { useThemeStore } from '@/stores/themeStore'
import { useSubscription } from '@/hooks/useSubscription'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { Lock } from '@phosphor-icons/react'
import { themeModeOptions } from '@/pages/settings/settingsConstants'

export function AppearanceSectionThemeMode() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isVoyager } = useSubscription()
  const communityBase = useCommunityBasePath()
  const theme = useThemeStore((s) => s.theme)
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)
  const setTheme = useThemeStore((s) => s.setTheme)

  if (!isVoyager) {
    return (
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('settings.appearance.themeMode')}</Label>
        <div className="flex items-center gap-3 p-3 rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle">
          <div className="flex-1 min-w-0">
            <p className="text-sm text-muted-foreground">{t('settings.appearance.themeLocked') || 'Theme customization is available with Voyager subscription'}</p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5 h-8 bg-transparent shrink-0" onClick={() => navigate(`${communityBase}/pricing`)}>
            <Lock className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('settings.appearance.unlockWithVoyager') || 'Unlock with Voyager'}</span>
          </Button>
        </div>
      </section>
    )
  }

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
