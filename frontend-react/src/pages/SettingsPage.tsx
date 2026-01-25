import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AccountSheet } from '@/components/AccountSheet'
import { SetupWizard, shouldShowSetupWizard } from '@/components/SetupWizard'
import { useTranslation } from '@/hooks/useTranslation'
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
  const isMobile = useIsMobile()

  // For mobile: null = show menu, string = show that section
  const [mobileActiveSection, setMobileActiveSection] = useState<string | null>(null)
  
  // Setup wizard state
  const [isWizardOpen, setIsWizardOpen] = useState(() => shouldShowSetupWizard())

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
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {/* Back button: on mobile in section view - back to menu; otherwise - back to app */}
            <Button
              variant="ghost"
              size="sm"
              onClick={isMobile && mobileActiveSection ? handleMobileBack : handleBackToApp}
              className="gap-1.5 h-8 px-2 text-sm shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="h-5 hidden sm:block" />
            <div className="min-w-0">
              <h1 className="text-base font-semibold truncate">
                {isMobile && mobileActiveSection
                  ? currentSectionLabel
                  : t('settings.title')}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsWizardOpen(true)}
              className="gap-1.5 h-8 hidden sm:flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="text-xs">{t('settings.runWizard') || 'Setup Wizard'}</span>
            </Button>
            <ThemeToggle />
            <AccountSheet />
          </div>
        </div>
      </header>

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
                    'hover:bg-muted/60 active:bg-muted',
                    item.inDevelopment && 'opacity-40'
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted/50">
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
          <div className="space-y-6">
            <SettingsContent section={mobileActiveSection} />
          </div>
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
            <main className="min-w-0 space-y-6">
              <SettingsContent section={currentSection} />
            </main>
          </div>
        )}
      </div>
      
      {/* Setup Wizard */}
      <SetupWizard
        open={isWizardOpen}
        onOpenChange={setIsWizardOpen}
      />
    </div>
  )
}
