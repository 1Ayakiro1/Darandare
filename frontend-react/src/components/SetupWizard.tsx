import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Moon, Monitor, Sparkles, Sun, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ThemeModeCard } from '@/components/settings/ThemeModeCard'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { useTranslation } from '@/hooks/useTranslation'
import { useThemeStore } from '@/stores/themeStore'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'

const WIZARD_COMPLETED_KEY = 'aetheris_setup_wizard_completed'

type WizardStep = 'welcome' | 'theme' | 'profile' | 'done'

interface SetupWizardProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete?: () => void
}

export function SetupWizard({ open, onOpenChange, onComplete }: SetupWizardProps) {
  const { t } = useTranslation()
  const { theme, setTheme } = useThemeStore()
  const { user, setUser } = useAuthStore()
  
  const [step, setStep] = useState<WizardStep>('welcome')
  const [nickname, setNickname] = useState(user?.nickname || '')
  
  const steps: WizardStep[] = ['welcome', 'theme', 'profile', 'done']
  const currentStepIndex = steps.indexOf(step)
  const progress = ((currentStepIndex + 1) / steps.length) * 100

  const goNext = () => {
    const nextIndex = currentStepIndex + 1
    if (nextIndex < steps.length) {
      setStep(steps[nextIndex])
    }
  }

  const goBack = () => {
    const prevIndex = currentStepIndex - 1
    if (prevIndex >= 0) {
      setStep(steps[prevIndex])
    }
  }

  const handleComplete = () => {
    // Save that wizard was completed
    localStorage.setItem(WIZARD_COMPLETED_KEY, 'true')
    
    // Update user nickname if changed
    if (nickname && nickname !== user?.nickname) {
      setUser({ ...user!, nickname })
    }
    
    onComplete?.()
    onOpenChange(false)
  }

  const themeModes = [
    { value: 'light' as const, label: t('settings.appearance.light') || 'Light', icon: Sun, preview: 'light' as const },
    { value: 'dark' as const, label: t('settings.appearance.dark') || 'Dark', icon: Moon, preview: 'dark' as const },
    { value: 'system' as const, label: t('settings.appearance.system') || 'System', icon: Monitor, preview: 'system' as const },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="p-6">
          {/* Welcome Step */}
          {step === 'welcome' && (
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold">
                  {t('wizard.welcomeTitle') || 'Welcome to Aetheris'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t('wizard.welcomeDescription') || "Let's personalize your experience in just a few steps."}
                </p>
              </div>
              <Button onClick={goNext} className="w-full gap-2">
                {t('wizard.getStarted') || "Let's get started"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Theme Step */}
          {step === 'theme' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-lg font-semibold">
                  {t('wizard.themeTitle') || 'Choose your theme'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t('wizard.themeDescription') || 'Select how you want the interface to look.'}
                </p>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                {themeModes.map((mode) => (
                  <ThemeModeCard
                    key={mode.value}
                    value={mode.value}
                    label={mode.label}
                    icon={mode.icon}
                    active={theme === mode.value}
                    onSelect={() => setTheme(mode.value)}
                    preview={mode.preview}
                  />
                ))}
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={goBack} className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  {t('common.back') || 'Back'}
                </Button>
                <Button onClick={goNext} className="flex-1 gap-2">
                  {t('common.continue') || 'Continue'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Profile Step */}
          {step === 'profile' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-lg font-semibold">
                  {t('wizard.profileTitle') || 'Set up your profile'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t('wizard.profileDescription') || 'Choose a nickname that will be displayed to others.'}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                    <User className="h-8 w-8 text-muted-foreground" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    {t('wizard.nickname') || 'Nickname'}
                  </label>
                  <Input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder={t('wizard.nicknamePlaceholder') || 'Enter your nickname'}
                    className="text-center"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={goBack} className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  {t('common.back') || 'Back'}
                </Button>
                <Button onClick={goNext} className="flex-1 gap-2">
                  {t('common.continue') || 'Continue'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Done Step */}
          {step === 'done' && (
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
                  <Check className="h-8 w-8 text-green-500" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold">
                  {t('wizard.doneTitle') || "You're all set!"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t('wizard.doneDescription') || 'Your preferences have been saved. You can change them anytime in Settings.'}
                </p>
              </div>
              <Button onClick={handleComplete} className="w-full gap-2">
                {t('wizard.startExploring') || 'Start exploring'}
                <Sparkles className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Step indicators */}
        <div className="flex justify-center gap-1.5 pb-4">
          {steps.map((s, index) => (
            <div
              key={s}
              className={cn(
                'h-1.5 rounded-full transition-all',
                index <= currentStepIndex ? 'bg-primary w-6' : 'bg-muted w-1.5'
              )}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Helper to check if wizard should be shown
export function shouldShowSetupWizard(): boolean {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(WIZARD_COMPLETED_KEY) !== 'true'
}

// Helper to reset wizard (for testing or re-running)
export function resetSetupWizard(): void {
  localStorage.removeItem(WIZARD_COMPLETED_KEY)
}
