import { useState } from 'react'
import { X, Envelope, Globe, MapPin, CircleNotch, Plus, LinkedinLogo } from '@phosphor-icons/react'
import { siDiscord, siTelegram, siX, siGithub, siYoutube, siReddit, siMastodon, siVk, siFacebook } from 'simple-icons'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Dialog, DialogContent } from '@/components/ui/dialog'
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

interface SocialLinksModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isMobile?: boolean
  firstName: string
  lastName: string
  contactEmail: string
  website: string
  location: string
  discordHandle: string
  telegramHandle: string
  twitterHandle: string
  githubHandle: string
  vkHandle: string
  whatsappHandle: string
  onFirstNameChange: (value: string) => void
  onLastNameChange: (value: string) => void
  onContactEmailChange: (value: string) => void
  onWebsiteChange: (value: string) => void
  onLocationChange: (value: string) => void
  onDiscordChange: (value: string) => void
  onTelegramChange: (value: string) => void
  onTwitterChange: (value: string) => void
  onGithubChange: (value: string) => void
  onVkChange: (value: string) => void
  onWhatsappChange: (value: string) => void
  onSave: () => Promise<void>
  onReset: () => void
  isSaving: boolean
  hasChanges: boolean
  t: (key: string, params?: Record<string, any>) => string
}

type SocialPlatform = 'discord' | 'telegram' | 'twitter' | 'github' | 'linkedin' | 'youtube' | 'reddit' | 'mastodon' | 'vk' | 'facebook'

interface SocialField {
  platform: SocialPlatform
  value: string
}

const simpleIconByPlatform: Partial<Record<SocialPlatform, { path: string; title: string }>> = {
  discord: siDiscord,
  telegram: siTelegram,
  twitter: siX,
  github: siGithub,
  youtube: siYoutube,
  reddit: siReddit,
  mastodon: siMastodon,
  vk: siVk,
  facebook: siFacebook,
}

function SocialPlatformIcon({ platform, className = 'h-4 w-4 shrink-0' }: { platform: SocialPlatform; className?: string }) {
  const icon = simpleIconByPlatform[platform]
  if (platform === 'linkedin') {
    return <LinkedinLogo className={className} aria-hidden />
  }
  if (!icon) return null
  return (
    <svg role="img" viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <title>{icon.title}</title>
      <path d={icon.path} />
    </svg>
  )
}

export function SocialLinksModal({
  open,
  onOpenChange,
  isMobile = false,
  firstName,
  lastName,
  contactEmail,
  website,
  location,
  discordHandle,
  telegramHandle,
  twitterHandle,
  githubHandle,
  vkHandle,
  whatsappHandle,
  onFirstNameChange,
  onLastNameChange,
  onContactEmailChange,
  onWebsiteChange,
  onLocationChange,
  onDiscordChange,
  onTelegramChange,
  onTwitterChange,
  onGithubChange,
  onVkChange,
  onWhatsappChange,
  onSave,
  onReset,
  isSaving,
  hasChanges,
  t,
}: SocialLinksModalProps) {
  // Accordion state
  const [openAccordion, setOpenAccordion] = useState<string>('contact')
  
  // Focus states for char counters
  const [focusedField, setFocusedField] = useState<string | null>(null)
  
  // Управление выбранными соцсетями
  const [selectedSocials, setSelectedSocials] = useState<SocialField[]>(() => {
    const socials: SocialField[] = []
    if (discordHandle) socials.push({ platform: 'discord', value: discordHandle })
    if (telegramHandle) socials.push({ platform: 'telegram', value: telegramHandle })
    if (twitterHandle) socials.push({ platform: 'twitter', value: twitterHandle })
    if (githubHandle) socials.push({ platform: 'github', value: githubHandle })
    return socials
  })

  const availablePlatforms: SocialPlatform[] = ['discord', 'telegram', 'twitter', 'github', 'linkedin', 'youtube', 'reddit', 'mastodon', 'vk', 'facebook']
  
  const getPlatformLabel = (platform: SocialPlatform) => {
    const labels: Record<SocialPlatform, string> = {
      discord: t('settings.profile.discord'),
      telegram: t('settings.profile.telegram'),
      twitter: t('settings.profile.twitter'),
      github: t('settings.profile.github'),
      linkedin: 'LinkedIn',
      youtube: 'YouTube',
      reddit: 'Reddit',
      mastodon: 'Mastodon',
      vk: t('settings.profile.vk'),
      facebook: 'Facebook',
    }
    return labels[platform]
  }

  const getPlatformIcon = (platform: SocialPlatform) => (
    <SocialPlatformIcon platform={platform} className="h-4 w-4" />
  )

  const getPlatformPlaceholder = (platform: SocialPlatform) => {
    const placeholders: Record<SocialPlatform, string> = {
      discord: 'username#1234 or discord.gg/invite',
      telegram: '@username or t.me/username',
      twitter: '@username or x.com/username',
      github: 'username or github.com/username',
      linkedin: 'linkedin.com/in/username',
      youtube: 'youtube.com/@channel',
      reddit: 'u/username or reddit.com/user/username',
      mastodon: '@username@instance.social',
      vk: 'vk.com/username',
      facebook: 'facebook.com/username',
    }
    return placeholders[platform]
  }

  const handleSocialChange = (index: number, value: string) => {
    const newSocials = [...selectedSocials]
    newSocials[index].value = value
    setSelectedSocials(newSocials)
    
    // Обновляем соответствующий handler
    const platform = newSocials[index].platform
    if (platform === 'discord') onDiscordChange(value)
    else if (platform === 'telegram') onTelegramChange(value)
    else if (platform === 'twitter') onTwitterChange(value)
    else if (platform === 'github') onGithubChange(value)
  }

  const handleAddSocial = (platform: SocialPlatform) => {
    setSelectedSocials([...selectedSocials, { platform, value: '' }])
  }

  const handleRemoveSocial = (index: number) => {
    const platform = selectedSocials[index].platform
    const newSocials = selectedSocials.filter((_, i) => i !== index)
    setSelectedSocials(newSocials)
    
    // Очищаем значение
    if (platform === 'discord') onDiscordChange('')
    else if (platform === 'telegram') onTelegramChange('')
    else if (platform === 'twitter') onTwitterChange('')
    else if (platform === 'github') onGithubChange('')
  }

  const usedPlatforms = new Set(selectedSocials.map(s => s.platform))
  const availableToAdd = availablePlatforms.filter(p => !usedPlatforms.has(p))

  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.profile.contactAndSocial')}</h2>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] hover:bg-surface-hover transition-colors shrink-0"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-4 min-h-0">
        <Accordion type="single" value={openAccordion} onValueChange={setOpenAccordion} collapsible>
        {/* Секция 1: Контактная информация (открыта по умолчанию) */}
        <AccordionItem value="contact">
          <AccordionTrigger>
            <Label className="text-sm font-semibold">{t('settings.profile.contactDetails')}</Label>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="space-y-2">
                <Label htmlFor="social-first-name" className="text-xs text-muted-foreground">{t('settings.profile.firstName')}</Label>
                <div className="relative">
                  <Input
                    id="social-first-name"
                    value={firstName}
                    onChange={(e) => onFirstNameChange(e.target.value)}
                    onFocus={() => setFocusedField('firstName')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={50}
                    className="h-10"
                  />
                  {focusedField === 'firstName' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {50 - firstName.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2">
                <Label htmlFor="social-last-name" className="text-xs text-muted-foreground">{t('settings.profile.lastName')}</Label>
                <div className="relative">
                  <Input
                    id="social-last-name"
                    value={lastName}
                    onChange={(e) => onLastNameChange(e.target.value)}
                    onFocus={() => setFocusedField('lastName')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={50}
                    className="h-10"
                  />
                  {focusedField === 'lastName' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {50 - lastName.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2">
                <Label htmlFor="social-email" className="text-xs text-muted-foreground">{t('settings.profile.contactEmail')}</Label>
                <div className="relative">
                  <Envelope size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="social-email"
                    value={contactEmail}
                    onChange={(e) => onContactEmailChange(e.target.value)}
                    onFocus={() => setFocusedField('contactEmail')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={254}
                    className="pl-9 h-10"
                  />
                  {focusedField === 'contactEmail' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {254 - contactEmail.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2">
                <Label htmlFor="social-website" className="text-xs text-muted-foreground">{t('settings.profile.website')}</Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="social-website"
                    value={website}
                    onChange={(e) => onWebsiteChange(e.target.value)}
                    onFocus={() => setFocusedField('website')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={512}
                    className="pl-9 h-10"
                  />
                  {focusedField === 'website' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {512 - website.length}
                    </span>
                  )}
                </div>
              </section>
              <section className="space-y-2 sm:col-span-2">
                <Label htmlFor="social-location" className="text-xs text-muted-foreground">{t('settings.profile.location')}</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="social-location"
                    value={location}
                    onChange={(e) => onLocationChange(e.target.value)}
                    onFocus={() => setFocusedField('location')}
                    onBlur={() => setFocusedField(null)}
                    placeholder=""
                    maxLength={120}
                    className="pl-9 h-10"
                  />
                  {focusedField === 'location' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                      {120 - location.length}
                    </span>
                  )}
                </div>
              </section>
            </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <Separator />

        {/* Секция 2: Социальные сети (свернута по умолчанию) */}
        <AccordionItem value="social">
          <AccordionTrigger>
            <Label className="text-sm font-semibold">{t('settings.profile.socialProfiles')}</Label>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4">
            {/* Выбранные соцсети */}
            {selectedSocials.length > 0 && (
              <div className="space-y-4">
                {selectedSocials.map((social, index) => (
                  <section key={index} className="flex gap-2 items-end">
                    <div className="flex-1 space-y-2">
                      <Label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <SocialPlatformIcon platform={social.platform} className="h-3.5 w-3.5 shrink-0" />
                        {getPlatformLabel(social.platform)}
                      </Label>
                      <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                          {getPlatformIcon(social.platform)}
                        </div>
                        <Input
                          value={social.value}
                          onChange={(e) => handleSocialChange(index, e.target.value)}
                          onFocus={() => setFocusedField(`social-${index}`)}
                          onBlur={() => setFocusedField(null)}
                          placeholder={getPlatformPlaceholder(social.platform)}
                          maxLength={120}
                          className="pl-9 h-10"
                        />
                        {focusedField === `social-${index}` && (
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                            {120 - social.value.length}
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 shrink-0"
                      onClick={() => handleRemoveSocial(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </section>
                ))}
              </div>
            )}

            {/* Добавить соцсеть */}
            {availableToAdd.length > 0 && (
              <Select value="" onValueChange={(value) => handleAddSocial(value as SocialPlatform)}>
                <SelectTrigger className="h-10 gap-2 text-left">
                  <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1 min-w-0">
                    <SelectValue placeholder={t('settings.profile.addSocial')} />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {availableToAdd.map((platform) => (
                    <SelectItem key={platform} value={platform}>
                      <span className="flex items-center gap-2">
                        <SocialPlatformIcon platform={platform} />
                        {getPlatformLabel(platform)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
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
        <Drawer.Title className="sr-only">{t('settings.profile.contactAndSocial')}</Drawer.Title>
        <Drawer.Description className="sr-only">{t('settings.profile.contactAndSocialDescription') || 'Contacts and social links'}</Drawer.Description>
        {content}
      </Drawer.Content>
    </Drawer>
  ) : (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
        {content}
      </DialogContent>
    </Dialog>
  )
}
