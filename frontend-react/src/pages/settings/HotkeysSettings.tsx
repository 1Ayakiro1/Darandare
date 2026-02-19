import { useEffect, useState } from 'react'
import { RotateCcw, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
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
      <section className="space-y-3">
        <div className="rounded-[var(--radius-md)] border border-border/60 divide-y divide-border/40">
          {actions.map(({ id, labelKey, descKey }) => {
            const combo = getKeybind(id)
            const isRecording = recording === id

            return (
              <button
                key={id}
                type="button"
                title={descKey ? t(descKey) : undefined}
                onClick={() => setRecording(isRecording ? null : id)}
                className={cn(
                  'flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/50',
                  isRecording && 'bg-primary/5'
                )}
              >
                <span className="text-sm min-w-0 truncate">{t(labelKey)}</span>
                <span
                  className={cn(
                    'inline-flex items-center shrink-0 rounded-[var(--radius-sm)] border px-2 py-0.5 font-mono text-[11px] leading-tight transition-all',
                    isRecording
                      ? 'border-primary bg-primary/10 text-primary animate-pulse'
                      : combo
                        ? 'border-border/60 bg-muted/50 text-muted-foreground'
                        : 'border-dashed border-border/40 text-muted-foreground/60'
                  )}
                >
                  {isRecording
                    ? t('settings.hotkeys.pressKeys')
                    : combo
                      ? formatKeyCombo(combo)
                      : '—'}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={handleReset} className="gap-2">
          <RotateCcw className="h-3.5 w-3.5" />
          {t('settings.hotkeys.resetToDefaults')}
        </Button>
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center justify-center h-9 w-9 min-h-[44px] min-w-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors border border-input"
              aria-label={t('settings.hotkeys.hint')}
            >
              <Info className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start" className="max-w-xs text-xs">
            {t('settings.hotkeys.hint')} {t('settings.hotkeys.browserNote')}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}
