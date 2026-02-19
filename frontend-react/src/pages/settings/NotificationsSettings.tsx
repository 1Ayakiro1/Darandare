import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'

type NotificationState = {
  pushComments: boolean
  pushReactions: boolean
}

export function NotificationsSettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const baseState = useMemo<NotificationState>(
    () => ({
      pushComments: true,
      pushReactions: true,
    }),
    []
  )
  const [preferences, setPreferences] = useState<NotificationState>(baseState)
  const initialRef = useRef(baseState)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    initialRef.current = baseState
    setPreferences(baseState)
  }, [baseState])

  const hasChanges = useMemo(
    () =>
      (Object.keys(preferences) as Array<keyof NotificationState>).some(
        (key) => preferences[key] !== initialRef.current[key]
      ),
    [preferences]
  )

  const handleToggle = (key: keyof NotificationState) => (next: boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: next }))
  }

  const handleReset = () => setPreferences(initialRef.current)

  const handleSave = async () => {
    setSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    initialRef.current = preferences
    setSaving(false)
    toast({
      title: t('settings.notifications.preferencesSaved'),
      description: t('settings.notifications.preferencesSavedDescription'),
    })
  }

  return (
    <div className="space-y-6">
      <SettingsSection>
        <div className="space-y-1">
          <SettingsRow
            label={t('settings.notifications.commentsOnArticles')}
            description={t('settings.notifications.commentsOnArticlesDescription')}
            toggle={{
              value: preferences.pushComments,
              onChange: handleToggle('pushComments'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.reactionsBookmarks')}
            description={t('settings.notifications.reactionsBookmarksDescription')}
            toggle={{
              value: preferences.pushReactions,
              onChange: handleToggle('pushReactions'),
            }}
          />
        </div>
      </SettingsSection>

      <div className="flex gap-2 justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={!hasChanges || saving}
        >
          {t('common.reset')}
        </Button>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={!hasChanges || saving}
          className="gap-2"
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {t('settings.notifications.saveSettings')}
        </Button>
      </div>
    </div>
  )
}
