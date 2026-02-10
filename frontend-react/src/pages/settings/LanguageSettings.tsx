import { useState } from 'react'
import { Label } from '@/components/ui/label'
import { PillsGroup } from '@/components/ui/pills-group'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { useI18nStore, type Language } from '@/stores/i18nStore'

export function LanguageSettings() {
  const { toast } = useToast()
  const { t, language } = useTranslation()
  const { setLanguage } = useI18nStore()
  const [saving, setSaving] = useState(false)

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
      <h2 className="text-lg font-semibold">{t('settings.language.title')}</h2>

      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('settings.language.title')}</Label>
        <PillsGroup
          layoutId="language-pill"
          value={language}
          onChange={(val) => handleLanguageChange(val as Language)}
          options={[
            { value: 'en', label: '🇬🇧 English' },
            { value: 'ru', label: '🇷🇺 Русский' },
          ]}
          align="start"
          inline
          className="!mb-0"
        />
      </section>
    </div>
  )
}
