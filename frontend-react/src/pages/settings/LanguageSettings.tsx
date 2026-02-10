import { useState } from 'react'
import { Check } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { useI18nStore, type Language } from '@/stores/i18nStore'
import { cn } from '@/lib/utils'

interface LanguageOption {
  code: string
  nativeLabel: string
  englishLabel: string
  available: boolean
}

const languages: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', available: true },
  { code: 'ru', nativeLabel: 'Русский', englishLabel: 'Russian', available: true },
  { code: 'uk', nativeLabel: 'Українська', englishLabel: 'Ukrainian', available: false },
  { code: 'de', nativeLabel: 'Deutsch', englishLabel: 'German', available: false },
  { code: 'fr', nativeLabel: 'Français', englishLabel: 'French', available: false },
  { code: 'es', nativeLabel: 'Español', englishLabel: 'Spanish', available: false },
  { code: 'pt', nativeLabel: 'Português', englishLabel: 'Portuguese', available: false },
  { code: 'ja', nativeLabel: '日本語', englishLabel: 'Japanese', available: false },
  { code: 'ko', nativeLabel: '한국어', englishLabel: 'Korean', available: false },
  { code: 'zh', nativeLabel: '中文', englishLabel: 'Chinese', available: false },
]

export function LanguageSettings() {
  const { toast } = useToast()
  const { t, language } = useTranslation()
  const { setLanguage } = useI18nStore()
  const [saving, setSaving] = useState(false)

  const handleLanguageChange = async (newLanguage: string) => {
    if (newLanguage === language || saving) return

    setSaving(true)
    setLanguage(newLanguage as Language)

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

      <div className="rounded-[var(--radius-md)] border border-border/60 divide-y divide-border/40 overflow-hidden">
        {languages.map((lang) => {
          const isActive = language === lang.code
          const isDisabled = !lang.available || saving

          return (
            <button
              key={lang.code}
              type="button"
              disabled={isDisabled}
              onClick={() => lang.available && handleLanguageChange(lang.code)}
              className={cn(
                'flex w-full items-center gap-3 px-3 py-3 text-left transition-colors',
                isActive && 'bg-primary/5',
                isDisabled && !isActive
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:bg-muted/50'
              )}
            >
              {/* Code badge */}
              <span
                className={cn(
                  'inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] text-[11px] font-bold uppercase shrink-0 tracking-wide',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/60 text-muted-foreground'
                )}
              >
                {lang.code}
              </span>

              {/* Label */}
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm font-medium truncate', !isActive && isDisabled && 'text-muted-foreground')}>
                  {lang.nativeLabel}
                </p>
                <p className="text-xs text-muted-foreground truncate">{lang.englishLabel}</p>
              </div>

              {/* Status */}
              {isActive ? (
                <Check className="h-4 w-4 text-primary shrink-0" />
              ) : !lang.available ? (
                <span className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider shrink-0">
                  {t('settings.language.comingSoon')}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
