import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Sliders,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { PillsGroup } from '@/components/ui/pills-group'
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

const positions: ToolbarPosition[] = ['left', 'right', 'top', 'bottom', 'floating']

export function EditorSettings() {
  const { t } = useTranslation()
  const editorSettings = useEditorSettingsStore()

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">{t('settings.editor.title')}</h2>

      {/* Toolbar Position */}
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('editor.toolbarPosition')}</Label>
        <PillsGroup
          layoutId="editor-position-pill"
          value={editorSettings.toolbarPosition}
          onChange={(val) => editorSettings.setToolbarPosition(val as ToolbarPosition)}
          options={positions.map((pos) => {
            const Icon = positionIcons[pos]
            return {
              value: pos,
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" />
                  {t(`editor.toolbarPosition${pos.charAt(0).toUpperCase() + pos.slice(1)}`)}
                </span>
              ),
            }
          })}
          align="start"
          inline
          compact
          className="!mb-0"
        />
      </section>

      <Separator />

      {/* Snap to Edge */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">{t('editor.enableSnapToEdge')}</Label>
          <Switch
            checked={editorSettings.enableSnapToEdge}
            onCheckedChange={(checked) => editorSettings.setEnableSnapToEdge(checked)}
          />
        </div>
      </section>

      <Separator />

      {/* Toolbar Buttons */}
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('editor.toolbarButtons')}</Label>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(editorSettings.toolbarButtons).map(([id, visible]) => (
            <button
              key={id}
              type="button"
              onClick={() => editorSettings.setToolbarButton(id as ToolbarButtonId, !visible)}
              className={cn(
                'rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium transition-all',
                visible
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border/60 text-muted-foreground hover:border-border hover:text-foreground'
              )}
            >
              {t(`editor.toolbarButton${id.charAt(0).toUpperCase() + id.slice(1)}`)}
            </button>
          ))}
        </div>
      </section>

      <Separator />

      {/* Reset */}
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
