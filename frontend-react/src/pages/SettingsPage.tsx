import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { TooltipProvider } from '@/components/ui/tooltip'

import { AccountSheet } from '@/components/AccountSheet'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cn } from '@/lib/utils'
import { settingsNavItems } from '@/pages/settings/settingsConstants'
import { ProfileSettings } from '@/pages/settings/ProfileSettings'
import { AppearanceSettings } from '@/pages/settings/AppearanceSettings'
import { LanguageSettings } from '@/pages/settings/LanguageSettings'
import { HotkeysSettings } from '@/pages/settings/HotkeysSettings'
import { EditorSettings } from '@/pages/settings/EditorSettings'
import { PrivacySettings } from '@/pages/settings/PrivacySettings'
import { NotificationsSettings } from '@/pages/settings/NotificationsSettings'
import { SessionsSettings } from '@/pages/settings/SessionsSettings'
import { BillingSettings } from '@/pages/settings/BillingSettings'

// Custom hook for responsive breakpoint
function useIsMobile(breakpoint = 1024) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
  )

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < breakpoint)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [breakpoint])

  return isMobile
}

// Settings content renderer
function SettingsContent({ section }: { section: string }) {
  switch (section) {
    case 'profile':
      return <ProfileSettings />
    case 'appearance':
      return <AppearanceSettings />
    case 'language':
      return <LanguageSettings />
    case 'hotkeys':
      return <HotkeysSettings />
    case 'editor':
      return <EditorSettings />
    case 'privacy':
      return <PrivacySettings />
    case 'notifications':
      return <NotificationsSettings />
    case 'sessions':
      return <SessionsSettings />
    case 'billing':
      return <BillingSettings />
    default:
      return <ProfileSettings />
  }
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const entryPathRef = useRef<string | null>(null)
  const { t } = useTranslation()
  useDocumentTitle(t('settings.title'))
  const isMobile = useIsMobile()
  
  // For mobile: null = show menu, string = show that section
  const [mobileActiveSection, setMobileActiveSection] = useState<string | null>(null)

  // Parse current section from URL (for desktop)
  const currentSection = location.pathname.split('/').pop() || 'profile'
  
  // Build nav items with labels
  const settingsNav = settingsNavItems.map(item => ({
    ...item,
    label: t(`settings.${item.id}.title`) || item.id.charAt(0).toUpperCase() + item.id.slice(1),
  }))

  // Track entry path for back navigation
  useEffect(() => {
    if (!entryPathRef.current) {
      const state = location.state as { from?: string } | null
      entryPathRef.current = state?.from ?? '/'
    }
  }, [location.state])

  // Handle back to previous page (exit settings)
  const handleBackToApp = () => {
    const fallback = entryPathRef.current ?? '/'
    navigate(fallback, { replace: true })
  }

  // Handle section navigation (desktop)
  const handleSectionNavigate = (sectionId: string) => {
    if (isMobile) {
      setMobileActiveSection(sectionId)
    } else {
    const targetPath = `/settings/${sectionId}`
    if (location.pathname !== targetPath) {
      navigate(targetPath, {
        replace: true,
        state: { from: entryPathRef.current ?? '/' },
      })
      }
    }
  }

  // Handle back from section to menu (mobile only)
  const handleMobileBack = () => {
    setMobileActiveSection(null)
  }

  // Get current section label for mobile header
  const currentSectionLabel = settingsNav.find(
    item => item.id === (isMobile ? mobileActiveSection : currentSection)
  )?.label

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="fixed top-0 left-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={isMobile && mobileActiveSection ? handleMobileBack : handleBackToApp}
              className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <h1 className="truncate text-base font-semibold text-foreground">
              {isMobile && mobileActiveSection
                ? currentSectionLabel
                : t('settings.title')}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <AccountSheet />
          </div>
        </div>
      </header>
      <div className="h-14 sm:h-16" />

      <div className="container py-4 sm:py-6 px-4 sm:px-6">
        {/* Mobile: Discord-style navigation */}
        {isMobile && !mobileActiveSection && (
          <nav className="space-y-1">
                  {settingsNav.map((item) => {
                    const Icon = item.icon
                    return (
                <button
                        key={item.id}
                  type="button"
                        onClick={() => handleSectionNavigate(item.id)}
                        className={cn(
                    'w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left transition-colors',
                    'hover:bg-surface-hover active:bg-muted',
                    item.inDevelopment && 'opacity-40'
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <span className="flex-1 text-sm font-medium">{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/60" />
                </button>
              )
            })}
          </nav>
        )}

        {/* Mobile: Section content */}
        {isMobile && mobileActiveSection && (
          <TooltipProvider delayDuration={150}>
            <div className="space-y-6">
              <SettingsContent section={mobileActiveSection} />
            </div>
          </TooltipProvider>
        )}

        {/* Desktop: Side-by-side layout */}
        {!isMobile && (
          <div className="grid gap-6 lg:grid-cols-[200px_1fr] xl:grid-cols-[240px_1fr]">
            {/* Sidebar */}
            <aside>
              <nav className="sticky top-20 space-y-0.5">
              {settingsNav.map((item) => {
                const Icon = item.icon
                const isActive = currentSection === item.id
                
                return (
                  <Button
                    key={item.id}
                    variant={isActive ? 'secondary' : 'ghost'}
                      className={cn(
                        'w-full justify-start gap-2 h-10 text-sm',
                        item.inDevelopment && 'opacity-40'
                      )}
                    onClick={() => handleSectionNavigate(item.id)}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate flex-1 text-left">{item.label}</span>
                  </Button>
                )
              })}
            </nav>
          </aside>

            {/* Content */}
            <TooltipProvider delayDuration={150}>
              <main id="main" className="min-w-0 space-y-6">
                <SettingsContent section={currentSection} />
              </main>
            </TooltipProvider>
                </div>
              )}
            </div>
          </div>
  )
}
