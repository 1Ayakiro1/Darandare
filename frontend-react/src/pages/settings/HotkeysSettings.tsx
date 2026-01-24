import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import {
  useHotkeysStore,
  formatKeyCombo,
  keyEventToCombo,
  type HotkeyActionId,
} from '@/stores/hotkeysStore'
import { cn } from '@/lib/utils'

export function HotkeysSettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { keybinds, setKeybind, getKeybind, resetToDefaults } = useHotkeysStore()
  const [recording, setRecording] = useState<HotkeyActionId | null>(null)

  const actions: Array<{ id: HotkeyActionId; labelKey: string; descKey?: string }> = [
    { id: 'createPost', labelKey: 'settings.hotkeys.createPost', descKey: 'settings.hotkeys.createPostDescription' },
    { id: 'goToForum', labelKey: 'settings.hotkeys.goToForum', descKey: 'settings.hotkeys.goToForumDescription' },
    { id: 'goToNotifications', labelKey: 'settings.hotkeys.goToNotifications', descKey: 'settings.hotkeys.goToNotificationsDescription' },
    { id: 'goToReadingList', labelKey: 'settings.hotkeys.goToReadingList', descKey: 'settings.hotkeys.goToReadingListDescription' },
    { id: 'goToSettings', labelKey: 'settings.hotkeys.goToSettings', descKey: 'settings.hotkeys.goToSettingsDescription' },
    { id: 'goToProfile', labelKey: 'settings.hotkeys.goToProfile', descKey: 'settings.hotkeys.goToProfileDescription' },
    { id: 'toggleTheme', labelKey: 'settings.hotkeys.toggleTheme', descKey: 'settings.hotkeys.toggleThemeDescription' },
  ]

  useEffect(() => {
    if (!recording) return
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setRecording(null)
        return
      }
      const combo = keyEventToCombo(e)
      e.preventDefault()
      e.stopPropagation()
      const prev = Object.entries(keybinds).find(([, v]) => v === combo && v)
      if (prev && prev[0] !== recording) {
        toast({
          title: t('settings.hotkeys.reassigned'),
          description: t('settings.hotkeys.reassignedDescription', { other: t('settings.hotkeys.' + prev[0]) }),
          variant: 'default',
        })
      }
      setKeybind(recording, combo)
      setRecording(null)
    }
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true })
  }, [recording, keybinds, setKeybind, t, toast])

  const handleReset = () => {
    resetToDefaults()
    toast({
      title: t('settings.hotkeys.resetDone'),
      description: t('settings.hotkeys.resetDoneDescription'),
    })
  }

  return (
    <div className="space-y-6">
      <SettingsSection
        title={t('settings.hotkeys.title')}
        description={t('settings.hotkeys.description')}
      >
        <div className="space-y-1">
          {actions.map(({ id, labelKey, descKey }, index) => {
            const combo = getKeybind(id)
            const isRecording = recording === id
            const isLast = index === actions.length - 1

            return (
              <div
                key={id}
                className={cn(
                  'flex items-center justify-between gap-4 py-3',
                  !isLast && 'border-b border-border/40'
                )}
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <p className="text-sm font-medium">{t(labelKey)}</p>
                  {descKey && (
                    <p className="text-xs text-muted-foreground">{t(descKey)}</p>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    'font-mono text-xs h-8 min-w-[100px] sm:min-w-[140px] justify-center shrink-0',
                    isRecording && 'ring-2 ring-primary border-primary'
                  )}
                  onClick={() => setRecording(isRecording ? null : id)}
                >
                  {isRecording
                    ? t('settings.hotkeys.pressKeys')
                    : combo
                      ? formatKeyCombo(combo)
                      : t('settings.hotkeys.notSet')}
                </Button>
              </div>
            )
          })}
        </div>
      </SettingsSection>

      <div className="space-y-3 rounded-lg border border-border/40 bg-muted/20 p-4">
        <p className="text-xs text-muted-foreground">{t('settings.hotkeys.hint')}</p>
        <p className="text-xs text-muted-foreground/80">{t('settings.hotkeys.browserNote')}</p>
      </div>

      <Button variant="outline" size="sm" onClick={handleReset} className="gap-2">
        <RotateCcw className="h-3.5 w-3.5" />
        {t('settings.hotkeys.resetToDefaults')}
      </Button>
    </div>
  )
}
