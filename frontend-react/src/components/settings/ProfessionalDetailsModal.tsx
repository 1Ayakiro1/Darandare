import { useState } from 'react'
import { CircleNotch, Users, Briefcase, Sparkle, X } from '@phosphor-icons/react'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  // Accordion state
  const [openAccordion, setOpenAccordion] = useState<string>('basic')
  
  // Focus states
  const [isFocusAreasFocused, setIsFocusAreasFocused] = useState(false)
  const [isLearningFocused, setIsLearningFocused] = useState(false)
  const [isAvailabilityFocused, setIsAvailabilityFocused] = useState(false)
  const [isCollaborationFocused, setIsCollaborationFocused] = useState(false)
  const [focusedField, setFocusedField] = useState<string | null>(null)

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
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.profile.professionalProfile')}</h2>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-4 min-h-0">
        <Accordion type="single" value={openAccordion} onValueChange={setOpenAccordion} collapsible>
        {/* Секция 1: Основная информация (открыта по умолчанию) */}
        <AccordionItem value="basic">
          <AccordionTrigger>
            <Label className="text-sm font-semibold">{t('settings.profile.basicInfo')}</Label>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-headline" className="text-xs text-muted-foreground">{t('settings.profile.headline')}</Label>
                <div className="relative">
                  <Input
                    id="prof-headline"
                    value={headline}
                    onChange={(e) => onHeadlineChange(e.target.value)}
                    onFocus={() => setFocusedField('headline')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={120}
                    className="h-10"
                  />
                  {focusedField === 'headline' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {120 - headline.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2">
                <Label htmlFor="prof-role" className="text-xs text-muted-foreground">{t('settings.profile.currentRole')}</Label>
                <div className="relative">
                  <Input
                    id="prof-role"
                    value={currentRole}
                    onChange={(e) => onCurrentRoleChange(e.target.value)}
                    onFocus={() => setFocusedField('currentRole')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={80}
                    className="h-10"
                  />
                  {focusedField === 'currentRole' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {80 - currentRole.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2">
                <Label htmlFor="prof-company" className="text-xs text-muted-foreground">{t('settings.profile.currentCompany')}</Label>
                <div className="relative">
                  <Input
                    id="prof-company"
                    value={currentCompany}
                    onChange={(e) => onCurrentCompanyChange(e.target.value)}
                    onFocus={() => setFocusedField('currentCompany')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={120}
                    className="h-10"
                  />
                  {focusedField === 'currentCompany' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {120 - currentCompany.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-experience" className="text-xs text-muted-foreground">{t('settings.profile.experience')}</Label>
                <div className="relative">
                  <Input
                    id="prof-experience"
                    value={experienceLevel}
                    onChange={(e) => onExperienceLevelChange(e.target.value)}
                    onFocus={() => setFocusedField('experienceLevel')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={60}
                    className="h-10"
                  />
                  {focusedField === 'experienceLevel' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {60 - experienceLevel.length}
                    </span>
                  )}
                </div>
              </section>
            </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <Separator />

        {/* Секция 2: Дополнительная информация (свернута по умолчанию) */}
        <AccordionItem value="additional">
          <AccordionTrigger>
            <Label className="text-sm font-semibold">{t('settings.profile.additionalDetails')}</Label>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="space-y-2">
                <Label htmlFor="prof-timezone" className="text-xs text-muted-foreground">{t('settings.profile.timezone')}</Label>
                <div className="relative">
                  <Input
                    id="prof-timezone"
                    value={timezone}
                    onChange={(e) => onTimezoneChange(e.target.value)}
                    onFocus={() => setFocusedField('timezone')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={80}
                    className="h-10"
                  />
                  {focusedField === 'timezone' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {80 - timezone.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2">
                <Label htmlFor="prof-pronouns" className="text-xs text-muted-foreground">{t('settings.profile.pronouns')}</Label>
                <div className="relative">
                  <Input
                    id="prof-pronouns"
                    value={pronouns}
                    onChange={(e) => onPronounsChange(e.target.value)}
                    onFocus={() => setFocusedField('pronouns')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={40}
                    className="h-10"
                  />
                  {focusedField === 'pronouns' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {40 - pronouns.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-languages" className="text-xs text-muted-foreground">{t('settings.profile.languages')}</Label>
                <div className="relative">
                  <Input
                    id="prof-languages"
                    value={languages}
                    onChange={(e) => onLanguagesChange(e.target.value)}
                    onFocus={() => setFocusedField('languages')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={120}
                    className="h-10"
                  />
                  {focusedField === 'languages' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {120 - languages.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-focus" className="text-xs text-muted-foreground">{t('settings.profile.focusAreas')}</Label>
                <div className="relative">
                  <textarea
                    id="prof-focus"
                    value={focusAreas}
                    onChange={(e) => onFocusAreasChange(e.target.value)}
                    onFocus={() => setIsFocusAreasFocused(true)}
                    onBlur={() => setIsFocusAreasFocused(false)}
                    placeholder=""
                    className={cn(
                      "min-h-[100px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all",
                      isFocusAreasFocused ? "pr-12" : "pr-4"
                    )}
                    maxLength={320}
                  />
                  {isFocusAreasFocused && (
                    <span className="absolute bottom-3 right-3 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {320 - focusAreas.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2 sm:col-span-2">
                <Label htmlFor="prof-learning" className="text-xs text-muted-foreground">{t('settings.profile.currentlyLearning')}</Label>
                <div className="relative">
                  <textarea
                    id="prof-learning"
                    value={currentlyLearning}
                    onChange={(e) => onCurrentlyLearningChange(e.target.value)}
                    onFocus={() => setIsLearningFocused(true)}
                    onBlur={() => setIsLearningFocused(false)}
                    placeholder=""
                    className={cn(
                      "min-h-[80px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all",
                      isLearningFocused ? "pr-12" : "pr-4"
                    )}
                    maxLength={280}
                  />
                  {isLearningFocused && (
                    <span className="absolute bottom-3 right-3 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {280 - currentlyLearning.length}
                    </span>
                  )}
                </div>
              </section>
            </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <Separator />

        {/* Секция 3: Доступность и контакты (свернута по умолчанию) */}
        <AccordionItem value="availability">
          <AccordionTrigger>
            <Label className="text-sm font-semibold">{t('settings.profile.availabilityAndContact')}</Label>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4">
            <section className="space-y-2">
              <Label className="text-xs text-muted-foreground">{t('settings.profile.availability')}</Label>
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
                  <Sparkle size={14} />
                  <span>{t('settings.profile.speaking')}</span>
                </Button>
              </div>
            </section>

            <section className="space-y-2">
              <Label htmlFor="prof-contact-method" className="text-xs text-muted-foreground">{t('settings.profile.preferredContactMethod')}</Label>
              <Select value={preferredContactMethod} onValueChange={onPreferredContactMethodChange}>
                <SelectTrigger id="prof-contact-method" className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {contactMethodOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="space-y-2">
                <Label htmlFor="prof-newsletter-name" className="text-xs text-muted-foreground">{t('settings.profile.newsletterName')}</Label>
                <div className="relative">
                  <Input
                    id="prof-newsletter-name"
                    value={newsletterName}
                    onChange={(e) => onNewsletterNameChange(e.target.value)}
                    onFocus={() => setFocusedField('newsletterName')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={80}
                    className="h-10"
                  />
                  {focusedField === 'newsletterName' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {80 - newsletterName.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2">
                <Label htmlFor="prof-newsletter-url" className="text-xs text-muted-foreground">{t('settings.profile.newsletterUrl')}</Label>
                <div className="relative">
                  <Input
                    id="prof-newsletter-url"
                    value={newsletterUrl}
                    onChange={(e) => onNewsletterUrlChange(e.target.value)}
                    onFocus={() => setFocusedField('newsletterUrl')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={512}
                    className="h-10"
                  />
                  {focusedField === 'newsletterUrl' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {512 - newsletterUrl.length}
                    </span>
                  )}
                </div>
              </section>
            </div>

            <section className="space-y-2">
              <Label htmlFor="prof-office-hours" className="text-xs text-muted-foreground">{t('settings.profile.officeHours')}</Label>
              <div className="relative">
                <Input
                  id="prof-office-hours"
                  value={officeHours}
                  onChange={(e) => onOfficeHoursChange(e.target.value)}
                  onFocus={() => setFocusedField('officeHours')}
                  onBlur={() => setFocusedField(null)}
                  placeholder=""
                  maxLength={200}
                  className="h-10"
                />
                {focusedField === 'officeHours' && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                    {200 - officeHours.length}
                  </span>
                )}
              </div>
            </section>

            <section className="space-y-2">
              <Label htmlFor="prof-availability-note" className="text-xs text-muted-foreground">{t('settings.profile.availabilityNote')}</Label>
              <div className="relative">
                <textarea
                  id="prof-availability-note"
                  value={availability}
                  onChange={(e) => onAvailabilityChange(e.target.value)}
                  onFocus={() => setIsAvailabilityFocused(true)}
                  onBlur={() => setIsAvailabilityFocused(false)}
                  placeholder=""
                  className={cn(
                    "min-h-[80px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all",
                    isAvailabilityFocused ? "pr-12" : "pr-4"
                  )}
                  maxLength={200}
                />
                {isAvailabilityFocused && (
                  <span className="absolute bottom-3 right-3 text-xs text-muted-foreground animate-in fade-in duration-200">
                    {200 - availability.length}
                  </span>
                )}
              </div>
            </section>

            <section className="space-y-2">
              <Label htmlFor="prof-collaboration" className="text-xs text-muted-foreground">{t('settings.profile.collaborationNotes')}</Label>
              <div className="relative">
                <textarea
                  id="prof-collaboration"
                  value={collaborationNotes}
                  onChange={(e) => onCollaborationNotesChange(e.target.value)}
                  onFocus={() => setIsCollaborationFocused(true)}
                  onBlur={() => setIsCollaborationFocused(false)}
                  placeholder=""
                  className={cn(
                    "min-h-[80px] w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all",
                    isCollaborationFocused ? "pr-12" : "pr-4"
                  )}
                  maxLength={240}
                />
                {isCollaborationFocused && (
                  <span className="absolute bottom-3 right-3 text-xs text-muted-foreground animate-in fade-in duration-200">
                    {240 - collaborationNotes.length}
                  </span>
                )}
              </div>
            </section>
            </div>
          </AccordionContent>
        </AccordionItem>
        </Accordion>
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button variant="ghost" onClick={onReset} disabled={!hasChanges || isSaving} className="flex-1">
          {t('common.reset')}
        </Button>
        <Button onClick={onSave} disabled={!hasChanges || isSaving} className="flex-1 gap-2">
          {isSaving ? (
            <>
              <CircleNotch size={16} className="animate-spin" />
              {t('settings.profile.saving')}
            </>
          ) : (
            t('common.save')
          )}
        </Button>
      </div>
    </div>
  )

  return isMobile ? (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <Drawer.Content className="h-[96dvh] min-h-[92vh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
        <Drawer.Title className="sr-only">{t('settings.profile.professionalProfile')}</Drawer.Title>
        <Drawer.Description className="sr-only">{t('settings.profile.professionalProfileDescription') || 'Professional details'}</Drawer.Description>
        {content}
      </Drawer.Content>
    </Drawer>
  ) : (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton aria-describedby="professional-details-desc">
        <DialogTitle className="sr-only">{headline}</DialogTitle>
        <DialogDescription id="professional-details-desc" className="sr-only">
          Professional details and preferences
        </DialogDescription>
        {content}
      </DialogContent>
    </Dialog>
  )
}
