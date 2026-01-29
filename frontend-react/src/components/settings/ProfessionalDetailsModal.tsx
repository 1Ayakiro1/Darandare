import { X, Loader2, Users, Briefcase, Sparkles, ChevronDown } from 'lucide-react'
import * as Collapsible from '@radix-ui/react-collapsible'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type { PreferredContactMethod } from '@/stores/profileDetailsStore'

interface ProfessionalDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isMobile?: boolean
  headline: string
  availability: string
  currentRole: string
  currentCompany: string
  experienceLevel: string
  timezone: string
  pronouns: string
  languages: string
  focusAreas: string
  currentlyLearning: string
  openToMentoring: boolean
  openToConsulting: boolean
  openToSpeaking: boolean
  preferredContactMethod: PreferredContactMethod
  newsletterName: string
  newsletterUrl: string
  officeHours: string
  collaborationNotes: string
  onHeadlineChange: (value: string) => void
  onAvailabilityChange: (value: string) => void
  onCurrentRoleChange: (value: string) => void
  onCurrentCompanyChange: (value: string) => void
  onExperienceLevelChange: (value: string) => void
  onTimezoneChange: (value: string) => void
  onPronounsChange: (value: string) => void
  onLanguagesChange: (value: string) => void
  onFocusAreasChange: (value: string) => void
  onCurrentlyLearningChange: (value: string) => void
  onOpenToMentoringChange: (value: boolean) => void
  onOpenToConsultingChange: (value: boolean) => void
  onOpenToSpeakingChange: (value: boolean) => void
  onPreferredContactMethodChange: (value: PreferredContactMethod) => void
  onNewsletterNameChange: (value: string) => void
  onNewsletterUrlChange: (value: string) => void
  onOfficeHoursChange: (value: string) => void
  onCollaborationNotesChange: (value: string) => void
  onSave: () => Promise<void>
  onReset: () => void
  isSaving: boolean
  hasChanges: boolean
  t: (key: string, params?: Record<string, any>) => string
}

export function ProfessionalDetailsModal({
  open,
  onOpenChange,
  isMobile = false,
  headline,
  availability,
  currentRole,
  currentCompany,
  experienceLevel,
  timezone,
  pronouns,
  languages,
  focusAreas,
  currentlyLearning,
  openToMentoring,
  openToConsulting,
  openToSpeaking,
  preferredContactMethod,
  newsletterName,
  newsletterUrl,
  officeHours,
  collaborationNotes,
  onHeadlineChange,
  onAvailabilityChange,
  onCurrentRoleChange,
  onCurrentCompanyChange,
  onExperienceLevelChange,
  onTimezoneChange,
  onPronounsChange,
  onLanguagesChange,
  onFocusAreasChange,
  onCurrentlyLearningChange,
  onOpenToMentoringChange,
  onOpenToConsultingChange,
  onOpenToSpeakingChange,
  onPreferredContactMethodChange,
  onNewsletterNameChange,
  onNewsletterUrlChange,
  onOfficeHoursChange,
  onCollaborationNotesChange,
  onSave,
  onReset,
  isSaving,
  hasChanges,
  t,
}: ProfessionalDetailsModalProps) {
  const contactMethodOptions: Array<{ value: PreferredContactMethod; label: string }> = [
    { value: 'email', label: t('settings.profile.preferredContactMethodEmail') },
    { value: 'direct-message', label: t('settings.profile.preferredContactMethodDirectMessage') },
    { value: 'schedule', label: t('settings.profile.preferredContactMethodSchedule') },
    { value: 'social', label: t('settings.profile.preferredContactMethodSocial') },
    { value: 'not-specified', label: t('settings.profile.preferredContactMethodNotSpecified') },
  ]

  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 pt-6 pb-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.profile.professionalProfile')}</h2>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-4 min-h-0">
        {/* Секция 1: Основная информация (открыта по умолчанию) */}
        <Collapsible.Root defaultOpen={true}>
          <Collapsible.Trigger className="flex items-center justify-between w-full group">
            <Label className="text-sm font-semibold">{t('settings.profile.basicInfo')}</Label>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </Collapsible.Trigger>
          <Collapsible.Content className="space-y-3 pt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-headline" className="text-sm">{t('settings.profile.headline')}</Label>
                <Input
                  id="prof-headline"
                  value={headline}
                  onChange={(e) => onHeadlineChange(e.target.value)}
                  placeholder={t('settings.profile.headlinePlaceholder')}
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prof-role" className="text-sm">{t('settings.profile.currentRole')}</Label>
                <Input
                  id="prof-role"
                  value={currentRole}
                  onChange={(e) => onCurrentRoleChange(e.target.value)}
                  placeholder="Design Director"
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prof-company" className="text-sm">{t('settings.profile.currentCompany')}</Label>
                <Input
                  id="prof-company"
                  value={currentCompany}
                  onChange={(e) => onCurrentCompanyChange(e.target.value)}
                  placeholder="Aetheris Studio"
                  className="h-10"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-experience" className="text-sm">{t('settings.profile.experience')}</Label>
                <Input
                  id="prof-experience"
                  value={experienceLevel}
                  onChange={(e) => onExperienceLevelChange(e.target.value)}
                  placeholder="8+ years"
                  className="h-10"
                />
              </div>
            </div>
          </Collapsible.Content>
        </Collapsible.Root>

        <Separator />

        {/* Секция 2: Дополнительная информация (свернута по умолчанию) */}
        <Collapsible.Root defaultOpen={false}>
          <Collapsible.Trigger className="flex items-center justify-between w-full group">
            <Label className="text-sm font-semibold">{t('settings.profile.additionalDetails')}</Label>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </Collapsible.Trigger>
          <Collapsible.Content className="space-y-3 pt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="prof-timezone" className="text-sm">{t('settings.profile.timezone')}</Label>
                <Input
                  id="prof-timezone"
                  value={timezone}
                  onChange={(e) => onTimezoneChange(e.target.value)}
                  placeholder="UTC+1 · CET"
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prof-pronouns" className="text-sm">{t('settings.profile.pronouns')}</Label>
                <Input
                  id="prof-pronouns"
                  value={pronouns}
                  onChange={(e) => onPronounsChange(e.target.value)}
                  placeholder="she/they"
                  className="h-10"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-languages" className="text-sm">{t('settings.profile.languages')}</Label>
                <Input
                  id="prof-languages"
                  value={languages}
                  onChange={(e) => onLanguagesChange(e.target.value)}
                  placeholder="English, Spanish, Catalan"
                  className="h-10"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-focus" className="text-sm">{t('settings.profile.focusAreas')}</Label>
                <textarea
                  id="prof-focus"
                  value={focusAreas}
                  onChange={(e) => onFocusAreasChange(e.target.value)}
                  placeholder="Product strategy, accessibility, editorial tooling"
                  className="min-h-[100px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  maxLength={320}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-learning" className="text-sm">{t('settings.profile.currentlyLearning')}</Label>
                <textarea
                  id="prof-learning"
                  value={currentlyLearning}
                  onChange={(e) => onCurrentlyLearningChange(e.target.value)}
                  placeholder="Studying motion systems and authoring workflows"
                  className="min-h-[80px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  maxLength={280}
                />
              </div>
            </div>
          </Collapsible.Content>
        </Collapsible.Root>

        <Separator />

        {/* Секция 3: Доступность и контакты (свернута по умолчанию) */}
        <Collapsible.Root defaultOpen={false}>
          <Collapsible.Trigger className="flex items-center justify-between w-full group">
            <Label className="text-sm font-semibold">{t('settings.profile.availabilityAndContact')}</Label>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </Collapsible.Trigger>
          <Collapsible.Content className="space-y-4 pt-3">
            {/* Availability toggles */}
            <div className="space-y-2">
              <Label className="text-sm">{t('settings.profile.availability')}</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={openToMentoring ? 'secondary' : 'outline'}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => onOpenToMentoringChange(!openToMentoring)}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>{t('settings.profile.mentoring')}</span>
                </Button>
                <Button
                  type="button"
                  variant={openToConsulting ? 'secondary' : 'outline'}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => onOpenToConsultingChange(!openToConsulting)}
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  <span>{t('settings.profile.consulting')}</span>
                </Button>
                <Button
                  type="button"
                  variant={openToSpeaking ? 'secondary' : 'outline'}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => onOpenToSpeakingChange(!openToSpeaking)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t('settings.profile.speaking')}</span>
                </Button>
              </div>
            </div>

            {/* Preferred Contact Method */}
            <div className="space-y-2">
              <Label className="text-sm">{t('settings.profile.preferredContactMethod')}</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {contactMethodOptions.map((option) => {
                  const isSelected = preferredContactMethod === option.value
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      variant={isSelected ? 'default' : 'outline'}
                      className={cn(
                        'justify-start h-auto py-2 px-3 text-left',
                        isSelected && 'border-primary'
                      )}
                      onClick={() => onPreferredContactMethodChange(option.value)}
                    >
                      <span className="text-sm truncate">{option.label}</span>
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Newsletter */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="prof-newsletter-name" className="text-sm">{t('settings.profile.newsletterName')}</Label>
                <Input
                  id="prof-newsletter-name"
                  value={newsletterName}
                  onChange={(e) => onNewsletterNameChange(e.target.value)}
                  placeholder="Field Notes"
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prof-newsletter-url" className="text-sm">{t('settings.profile.newsletterUrl')}</Label>
                <Input
                  id="prof-newsletter-url"
                  value={newsletterUrl}
                  onChange={(e) => onNewsletterUrlChange(e.target.value)}
                  placeholder="https://newsletter.example.com"
                  className="h-10"
                />
              </div>
            </div>

            {/* Office Hours */}
            <div className="space-y-2">
              <Label htmlFor="prof-office-hours" className="text-sm">{t('settings.profile.officeHours')}</Label>
              <Input
                id="prof-office-hours"
                value={officeHours}
                onChange={(e) => onOfficeHoursChange(e.target.value)}
                placeholder="Replies within 48h · 10:00-16:00 CET"
                className="h-10"
              />
            </div>

            {/* Availability Note */}
            <div className="space-y-2">
              <Label htmlFor="prof-availability-note" className="text-sm">{t('settings.profile.availabilityNote')}</Label>
              <textarea
                id="prof-availability-note"
                value={availability}
                onChange={(e) => onAvailabilityChange(e.target.value)}
                placeholder={t('settings.profile.availabilityPlaceholder')}
                className="min-h-[80px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                maxLength={200}
              />
            </div>

            {/* Collaboration Notes */}
            <div className="space-y-2">
              <Label htmlFor="prof-collaboration" className="text-sm">{t('settings.profile.collaborationNotes')}</Label>
              <textarea
                id="prof-collaboration"
                value={collaborationNotes}
                onChange={(e) => onCollaborationNotesChange(e.target.value)}
                placeholder="Open to paired writing, guest lectures, design audits"
                className="min-h-[80px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                maxLength={240}
              />
            </div>
          </Collapsible.Content>
        </Collapsible.Root>
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button variant="ghost" onClick={onReset} disabled={!hasChanges || isSaving} className="flex-1">
          {t('common.reset')}
        </Button>
        <Button onClick={onSave} disabled={!hasChanges || isSaving} className="flex-1 gap-2">
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('settings.profile.saving')}
            </>
          ) : (
            t('settings.profile.saveChanges')
          )}
        </Button>
      </div>
    </div>
  )

  return isMobile ? (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] p-0 gap-0">
        {content}
      </SheetContent>
    </Sheet>
  ) : (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col">
        {content}
      </DialogContent>
    </Dialog>
  )
}
