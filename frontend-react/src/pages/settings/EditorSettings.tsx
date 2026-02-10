import { useState } from 'react'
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
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { useTranslation } from '@/hooks/useTranslation'
import { useEditorSettingsStore, type ToolbarButtonId } from '@/stores/editorSettingsStore'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'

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
  const [isButtonsModalOpen, setIsButtonsModalOpen] = useState(false)
  const isMobile = useMediaQuery(`(max-width: ${MOBILE_BREAKPOINT}px)`)

  const enabledButtons = Object.entries(editorSettings.toolbarButtons).filter(([, v]) => v)
  const totalButtons = Object.keys(editorSettings.toolbarButtons).length

  const buttonsModalContent = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('editor.toolbarButtons')}</h2>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
        <div className="divide-y divide-border/40">
          {Object.entries(editorSettings.toolbarButtons).map(([id, visible]) => (
            <div key={id} className="flex items-center justify-between px-6 py-3">
              <Label className="text-sm">
                {t(`editor.toolbarButton${id.charAt(0).toUpperCase() + id.slice(1)}`)}
              </Label>
              <Switch
                checked={visible}
                onCheckedChange={(checked) =>
                  editorSettings.setToolbarButton(id as ToolbarButtonId, checked)
                }
              />
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button variant="ghost" onClick={() => setIsButtonsModalOpen(false)} className="flex-1">
          {t('common.cancel')}
        </Button>
        <Button onClick={() => setIsButtonsModalOpen(false)} className="flex-1">
          {t('common.save')}
        </Button>
      </div>
    </div>
  )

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
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">{t('editor.toolbarButtons')}</Label>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-8"
            onClick={() => setIsButtonsModalOpen(true)}
          >
            <Sliders className="h-3.5 w-3.5" />
            {enabledButtons.length}/{totalButtons}
          </Button>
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

      {/* Toolbar Buttons Modal */}
      {isMobile ? (
        <Sheet open={isButtonsModalOpen} onOpenChange={setIsButtonsModalOpen}>
          <SheetContent side="bottom" className="h-[92vh] p-0 gap-0" hideCloseButton>
            {buttonsModalContent}
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={isButtonsModalOpen} onOpenChange={setIsButtonsModalOpen}>
          <DialogContent className="max-w-md h-[70vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
            {buttonsModalContent}
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
