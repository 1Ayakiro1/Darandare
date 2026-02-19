import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { useToast } from '@/components/ui/use-toast'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'

type PrivacyState = {
  showEmail: boolean
  showLastSeen: boolean
  allowMessages: boolean
  shareActivity: boolean
}

export function PrivacySettings() {
  const { t } = useTranslation()
  const { user } = useAuthStore((state) => ({ user: state.user }))
  const { toast } = useToast()

  const baseSettings = useMemo<PrivacyState>(
    () => ({
      showEmail: user?.showEmail ?? false,
      showLastSeen: user?.showLastSeen ?? false,
      allowMessages: true,
      shareActivity: true,
    }),
    [user?.id, user?.showEmail, user?.showLastSeen]
  )

  const [privacy, setPrivacy] = useState<PrivacyState>(baseSettings)
  const initialRef = useRef(baseSettings)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    initialRef.current = baseSettings
    setPrivacy(baseSettings)
  }, [baseSettings])

  const hasChanges = useMemo(
    () =>
      (Object.keys(privacy) as Array<keyof PrivacyState>).some(
        (key) => privacy[key] !== initialRef.current[key]
      ),
    [privacy]
  )

  const handleToggle = (key: keyof PrivacyState) => (next: boolean) => {
    setPrivacy((prev) => ({ ...prev, [key]: next }))
  }

  const handleReset = () => {
    setPrivacy(initialRef.current)
  }

  const handleSave = async () => {
    setSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    initialRef.current = privacy
    setSaving(false)
    toast({
      title: t('settings.privacy.preferencesSaved'),
      description: t('settings.privacy.preferencesSavedDescription'),
    })
  }

  return (
    <div className="space-y-6">
      <SettingsSection>
        <div className="space-y-1">
          <SettingsRow
            label={t('settings.privacy.showContactEmail')}
            description={t('settings.privacy.showContactEmailDescription')}
            toggle={{
              value: privacy.showEmail,
              onChange: handleToggle('showEmail'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.privacy.showLastSeen')}
            description={t('settings.privacy.showLastSeenDescription')}
            toggle={{
              value: privacy.showLastSeen,
              onChange: handleToggle('showLastSeen'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.privacy.allowDirectMessages')}
            description={t('settings.privacy.allowDirectMessagesDescription')}
            toggle={{
              value: privacy.allowMessages,
              onChange: handleToggle('allowMessages'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.privacy.showReadingActivity')}
            description={t('settings.privacy.showReadingActivityDescription')}
            toggle={{
              value: privacy.shareActivity,
              onChange: handleToggle('shareActivity'),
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
          {t('settings.privacy.saveSettings')}
        </Button>
      </div>
    </div>
  )
}
