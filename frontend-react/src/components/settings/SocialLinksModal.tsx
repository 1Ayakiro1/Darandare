import { useState } from 'react'
import { X, Mail, Globe, MapPin, MessageCircle, Send, Twitter, Github, Loader2 } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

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
  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 pt-6 pb-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.profile.contactAndSocial')}</h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onOpenChange(false)}
          className="h-8 w-8 shrink-0 rounded-md"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-6 min-h-0">
        {/* Contact Details */}
        <section className="space-y-3">
          <Label className="text-sm font-semibold">{t('settings.profile.contactDetails')}</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="social-first-name" className="text-sm">{t('settings.profile.firstName')}</Label>
              <Input
                id="social-first-name"
                value={firstName}
                onChange={(e) => onFirstNameChange(e.target.value)}
                placeholder="Alex"
                className="h-10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-last-name" className="text-sm">{t('settings.profile.lastName')}</Label>
              <Input
                id="social-last-name"
                value={lastName}
                onChange={(e) => onLastNameChange(e.target.value)}
                placeholder="Rivera"
                className="h-10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-email" className="text-sm">{t('settings.profile.contactEmail')}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-email"
                  value={contactEmail}
                  onChange={(e) => onContactEmailChange(e.target.value)}
                  placeholder="hello@aetheris.dev"
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-website" className="text-sm">{t('settings.profile.website')}</Label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-website"
                  value={website}
                  onChange={(e) => onWebsiteChange(e.target.value)}
                  placeholder="https://aetheris.dev"
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="social-location" className="text-sm">{t('settings.profile.location')}</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-location"
                  value={location}
                  onChange={(e) => onLocationChange(e.target.value)}
                  placeholder="Valencia, Spain"
                  className="pl-9 h-10"
                />
              </div>
            </div>
          </div>
        </section>

        <Separator />

        {/* Social Profiles */}
        <section className="space-y-3">
          <Label className="text-sm font-semibold">{t('settings.profile.socialProfiles')}</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="social-discord" className="text-sm">{t('settings.profile.discord')}</Label>
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-discord"
                  value={discordHandle}
                  onChange={(e) => onDiscordChange(e.target.value)}
                  placeholder="username or discord.gg/..."
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-telegram" className="text-sm">{t('settings.profile.telegram')}</Label>
              <div className="relative">
                <Send className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-telegram"
                  value={telegramHandle}
                  onChange={(e) => onTelegramChange(e.target.value)}
                  placeholder="t.me/username"
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-twitter" className="text-sm">{t('settings.profile.twitter')}</Label>
              <div className="relative">
                <Twitter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-twitter"
                  value={twitterHandle}
                  onChange={(e) => onTwitterChange(e.target.value)}
                  placeholder="@username"
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-github" className="text-sm">{t('settings.profile.github')}</Label>
              <div className="relative">
                <Github className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-github"
                  value={githubHandle}
                  onChange={(e) => onGithubChange(e.target.value)}
                  placeholder="github.com/username"
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-vk" className="text-sm">{t('settings.profile.vk')}</Label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-vk"
                  value={vkHandle}
                  onChange={(e) => onVkChange(e.target.value)}
                  placeholder="vk.com/username"
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="social-whatsapp" className="text-sm">{t('settings.profile.whatsapp')}</Label>
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="social-whatsapp"
                  value={whatsappHandle}
                  onChange={(e) => onWhatsappChange(e.target.value)}
                  placeholder="+1234567890"
                  className="pl-9 h-10"
                />
              </div>
            </div>
          </div>
        </section>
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
      <DialogContent className="max-w-2xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
        {content}
      </DialogContent>
    </Dialog>
  )
}
