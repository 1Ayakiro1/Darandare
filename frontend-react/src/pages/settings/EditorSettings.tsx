import { ArrowCounterClockwise } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { useTranslation } from '@/hooks/useTranslation'
import { useBlocknoteEditorSettingsStore } from '@/stores/blocknoteEditorSettingsStore'

export function EditorSettings() {
  const { t } = useTranslation()
  const spellcheck = useBlocknoteEditorSettingsStore((s) => s.spellcheck)
  const setSpellcheck = useBlocknoteEditorSettingsStore((s) => s.setSpellcheck)
  const formattingToolbar = useBlocknoteEditorSettingsStore((s) => s.formattingToolbar)
  const setFormattingToolbar = useBlocknoteEditorSettingsStore((s) => s.setFormattingToolbar)
  const linkToolbar = useBlocknoteEditorSettingsStore((s) => s.linkToolbar)
  const setLinkToolbar = useBlocknoteEditorSettingsStore((s) => s.setLinkToolbar)
  const sideMenu = useBlocknoteEditorSettingsStore((s) => s.sideMenu)
  const setSideMenu = useBlocknoteEditorSettingsStore((s) => s.setSideMenu)
  const resetSettings = useBlocknoteEditorSettingsStore((s) => s.resetSettings)

  return (
    <div className="space-y-6">
      <SettingsSection>
        <div className="space-y-1">
          <SettingsRow
            label={t('settings.editor.spellcheck')}
            toggle={{ value: spellcheck, onChange: setSpellcheck }}
            separator
          />
          <SettingsRow
            label={t('settings.editor.formattingToolbar')}
            toggle={{ value: formattingToolbar, onChange: setFormattingToolbar }}
            separator
          />
          <SettingsRow
            label={t('settings.editor.linkToolbar')}
            toggle={{ value: linkToolbar, onChange: setLinkToolbar }}
            separator
          />
          <SettingsRow
            label={t('settings.editor.sideMenu')}
            toggle={{ value: sideMenu, onChange: setSideMenu }}
          />
        </div>
      </SettingsSection>

      <Button variant="outline" size="sm" onClick={() => resetSettings()} className="gap-2">
        <ArrowCounterClockwise size={14} />
        {t('settings.editor.resetToDefaults')}
      </Button>
    </div>
  )
}
