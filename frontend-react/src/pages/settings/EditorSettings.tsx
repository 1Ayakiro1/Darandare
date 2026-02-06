import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Sliders, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { Switch } from '@/components/ui/switch'
import { useTranslation } from '@/hooks/useTranslation'
import { useEditorSettingsStore, type ToolbarButtonId } from '@/stores/editorSettingsStore'
import { cn } from '@/lib/utils'

type ToolbarPosition = 'left' | 'right' | 'top' | 'bottom' | 'floating'

const positionIcons: Record<ToolbarPosition, typeof ChevronLeft> = {
  left: ChevronLeft,
  right: ChevronRight,
  top: ChevronUp,
  bottom: ChevronDown,
  floating: Sliders,
}

export function EditorSettings() {
  const { t } = useTranslation()
  const editorSettings = useEditorSettingsStore()

  const positions: ToolbarPosition[] = ['left', 'right', 'top', 'bottom', 'floating']

  return (
    <div className="space-y-6">
      <SettingsSection
        title={t('settings.editor.title')}
        description={t('settings.editor.description')}
      >
        {/* Toolbar Position */}
        <div className="space-y-3">
          <p className="text-sm font-medium">{t('editor.toolbarPosition')}</p>
          <div className="flex flex-wrap gap-2">
            {positions.map((pos) => {
              const Icon = positionIcons[pos]
              const isActive = editorSettings.toolbarPosition === pos
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => editorSettings.setToolbarPosition(pos)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 px-4 py-3 rounded-lg border transition-all min-w-[70px]',
                    'hover:border-primary/50 hover:bg-surface-hover',
                    isActive
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border/60'
                  )}
                >
                  <Icon className={cn('h-5 w-5', isActive ? 'text-primary' : 'text-muted-foreground')} />
                  <span className={cn('text-xs', isActive ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                    {t(`editor.toolbarPosition${pos.charAt(0).toUpperCase() + pos.slice(1)}`)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Toolbar Buttons */}
        <div className="space-y-3 pt-2">
          <p className="text-sm font-medium">{t('editor.toolbarButtons')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Object.entries(editorSettings.toolbarButtons).map(([id, visible]) => (
              <div
                key={id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2.5"
              >
                <span className="text-sm">
                  {t(`editor.toolbarButton${id.charAt(0).toUpperCase() + id.slice(1)}`)}
                </span>
                <Switch
                  checked={Boolean(visible)}
                  onCheckedChange={(checked) =>
                    editorSettings.setToolbarButton(id as ToolbarButtonId, checked)
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </SettingsSection>

      <Button
        variant="outline"
        size="sm"
        onClick={() => editorSettings.resetSettings()}
        className="gap-2"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {t('common.reset')}
      </Button>
    </div>
  )
}
