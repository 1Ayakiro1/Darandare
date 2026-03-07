import { useEffect, useState } from 'react'
import { ArrowCounterClockwise, Info } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { toast } from 'sonner'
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
  const { keybinds, setKeybind, getKeybind, resetToDefaults } = useHotkeysStore()
  const [recording, setRecording] = useState<HotkeyActionId | null>(null)

  const actions: Array<{ id: HotkeyActionId; labelKey: string; descKey?: string }> = [
    { id: 'createPost', labelKey: 'settings.hotkeys.createPost', descKey: 'settings.hotkeys.createPostDescription' },
    { id: 'goToForum', labelKey: 'settings.hotkeys.goToForum', descKey: 'settings.hotkeys.goToForumDescription' },
    { id: 'goToNotifications', labelKey: 'settings.hotkeys.goToNotifications', descKey: 'settings.hotkeys.goToNotificationsDescription' },
    { id: 'goToBookmarks', labelKey: 'settings.hotkeys.goToBookmarks', descKey: 'settings.hotkeys.goToBookmarksDescription' },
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
        toast(t('settings.hotkeys.reassigned'))
      }
      setKeybind(recording, combo)
      setRecording(null)
    }
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true })
  }, [recording, keybinds, setKeybind, t])

  const handleReset = () => {
    resetToDefaults()
    toast.success(t('settings.hotkeys.resetDone'))
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle divide-y divide-border/40">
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
                    'inline-flex items-center justify-center shrink-0 min-h-[1.25rem] rounded-[var(--radius-sm)] px-2.5 py-1 text-sm leading-none transition-all',
                    isRecording
                      ? 'bg-primary/5 text-primary animate-pulse'
                      : combo
                        ? 'border-0 bg-surface-subtle text-muted-foreground'
                        : 'border border-dashed border-border/40 bg-transparent text-muted-foreground/60'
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
          <ArrowCounterClockwise size={14} />
          {t('settings.hotkeys.resetToDefaults')}
        </Button>
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center justify-center h-9 w-9 min-h-[44px] min-w-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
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
