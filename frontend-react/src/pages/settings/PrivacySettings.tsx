import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Download,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { useToast } from '@/components/ui/use-toast'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'

type PrivacyState = {
  profilePublic: boolean
  showEmail: boolean
  showLastSeen: boolean
  allowMessages: boolean
  allowSearch: boolean
  shareActivity: boolean
  enableTwoFactor: boolean
}

export function PrivacySettings() {
  const { t } = useTranslation()
  const { user } = useAuthStore((state) => ({ user: state.user }))
  const { toast } = useToast()

  const baseSettings = useMemo<PrivacyState>(
    () => ({
      profilePublic: user?.isProfilePublic ?? true,
      showEmail: user?.showEmail ?? false,
      showLastSeen: user?.showLastSeen ?? false,
      allowMessages: true,
      allowSearch: true,
      shareActivity: true,
      enableTwoFactor: false,
    }),
    [user?.id, user?.isProfilePublic, user?.showEmail, user?.showLastSeen]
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
      <SettingsSection
        title={t('settings.privacy.title')}
        description={t('settings.privacy.description')}
      >
        <div className="space-y-1">
          <SettingsRow
            label={t('settings.privacy.publicProfile')}
            description={t('settings.privacy.publicProfileDescription')}
            toggle={{
              value: privacy.profilePublic,
              onChange: handleToggle('profilePublic'),
            }}
            separator
          />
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
            label={t('settings.privacy.allowSearchIndexing')}
            description={t('settings.privacy.allowSearchIndexingDescription')}
            toggle={{
              value: privacy.allowSearch,
              onChange: handleToggle('allowSearch'),
            }}
            separator
          >
            {privacy.allowSearch && (
              <Badge variant="secondary" className="text-[10px]">
                {t('settings.privacy.recommended')}
              </Badge>
            )}
          </SettingsRow>
          <SettingsRow
            label={t('settings.privacy.showReadingActivity')}
            description={t('settings.privacy.showReadingActivityDescription')}
            toggle={{
              value: privacy.shareActivity,
              onChange: handleToggle('shareActivity'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.privacy.twoFactorAuthentication')}
            description={t('settings.privacy.twoFactorAuthenticationDescription')}
            toggle={{
              value: privacy.enableTwoFactor,
              onChange: handleToggle('enableTwoFactor'),
            }}
          >
            <Badge variant="outline" className="text-[10px] text-primary">
              {t('settings.privacy.comingSoon')}
            </Badge>
          </SettingsRow>
        </div>
      </SettingsSection>

      <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-muted/20 p-4">
        <AlertTriangle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
        <div className="space-y-2 flex-1">
          <p className="text-sm font-medium">{t('settings.privacy.dataExportTitle')}</p>
          <p className="text-xs text-muted-foreground">
            {t('settings.privacy.dataExportDescription')}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 h-8"
            onClick={() =>
              toast({
                title: t('settings.privacy.requestSubmitted'),
                description: t('settings.privacy.requestSubmittedDescription'),
              })
            }
          >
            <Download className="h-3.5 w-3.5" />
            {t('settings.privacy.requestExport')}
          </Button>
        </div>
      </div>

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
