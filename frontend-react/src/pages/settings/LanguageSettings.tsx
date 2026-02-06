import { useState } from 'react'
import { Check, Globe } from 'lucide-react'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { useI18nStore, type Language } from '@/stores/i18nStore'
import { cn } from '@/lib/utils'

const languageFlags: Record<Language, string> = {
  en: '🇬🇧',
  ru: '🇷🇺',
}

export function LanguageSettings() {
  const { toast } = useToast()
  const { t, language } = useTranslation()
  const { setLanguage } = useI18nStore()
  const [saving, setSaving] = useState(false)

  const languageOptions: Array<{ value: Language; label: string; nativeLabel: string }> = [
    {
      value: 'en',
      label: t('settings.language.english'),
      nativeLabel: 'English',
    },
    {
      value: 'ru',
      label: t('settings.language.russian'),
      nativeLabel: 'Русский',
    },
  ]

  const handleLanguageChange = async (newLanguage: Language) => {
    if (newLanguage === language || saving) return

    setSaving(true)
    setLanguage(newLanguage)

    await new Promise((resolve) => setTimeout(resolve, 300))

    setSaving(false)
    toast({
      title: t('settings.language.languageSaved'),
      description: t('settings.language.languageDescription'),
    })

    setTimeout(() => {
      window.location.reload()
    }, 500)
  }

  return (
    <div className="space-y-6">
      <SettingsSection
        title={t('settings.language.title')}
        description={t('settings.language.description')}
      >
        <div className="space-y-2">
          {languageOptions.map((option) => {
            const isActive = language === option.value
            return (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                onClick={() => handleLanguageChange(option.value)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3 rounded-lg border transition-all text-left',
                  'hover:border-primary/50 hover:bg-surface-hover',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  isActive
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : 'border-border/60'
                )}
              >
                <span className="text-2xl">{languageFlags[option.value]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{option.nativeLabel}</p>
                  <p className="text-xs text-muted-foreground">{option.label}</p>
                </div>
                {isActive && <Check className="h-4 w-4 text-primary shrink-0" />}
              </button>
            )
          })}
        </div>
      </SettingsSection>

      <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-muted/20 p-4">
        <Globe className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground">
          {t('settings.language.languageDescription')}
        </p>
      </div>
    </div>
  )
}
