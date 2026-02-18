import { useEffect, useState } from 'react'
import { useNavigate, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'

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

const SETTINGS_BASE = '/community/settings'

// Custom hook for responsive breakpoint (match app shell mobile)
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
  const { section: sectionParam } = useParams<{ section: string }>()
  const { t } = useTranslation()
  useDocumentTitle(t('settings.title'))
  const isMobile = useIsMobile()

  const pathname = location.pathname
  const currentSection = sectionParam ?? 'profile'
  const isSettingsListRoute = pathname === SETTINGS_BASE || pathname === `${SETTINGS_BASE}/`

  const settingsNav = settingsNavItems.map((item) => ({
    ...item,
    label: t(`settings.${item.id}.title`) || item.id.charAt(0).toUpperCase() + item.id.slice(1),
  }))

  const handleSectionNavigate = (sectionId: string) => {
    navigate(`${SETTINGS_BASE}/${sectionId}`, { replace: true })
  }

  const handleMobileBackToList = () => {
    navigate(SETTINGS_BASE, { replace: true })
  }

  // Desktop: ensure a section in URL so second panel highlights correctly
  useEffect(() => {
    if (!isMobile && (pathname === SETTINGS_BASE || pathname === `${SETTINGS_BASE}/`)) {
      navigate(`${SETTINGS_BASE}/profile`, { replace: true })
    }
  }, [isMobile, pathname, navigate])

  return (
    <div className="container py-4 sm:py-6 px-4 sm:px-6">
      {/* Mobile: list of sections */}
      {isMobile && isSettingsListRoute && (
        <nav className="space-y-1" aria-label={t('settings.title')}>
          {settingsNav.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionNavigate(item.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left transition-colors min-h-[44px]',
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

      {/* Mobile: section content with back to list */}
      {isMobile && !isSettingsListRoute && (
        <div className="space-y-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMobileBackToList}
            className="gap-2 -ml-2 min-h-[44px] min-w-[44px]"
            aria-label={t('common.back')}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>{t('common.back')}</span>
          </Button>
          <TooltipProvider delayDuration={150}>
            <div className="space-y-6">
              <SettingsContent section={currentSection} />
            </div>
          </TooltipProvider>
        </div>
      )}

      {/* Desktop: only content; nav is in AppShellSecondPanel */}
      {!isMobile && (
        <TooltipProvider delayDuration={150}>
          <main className="min-w-0 space-y-6">
            <SettingsContent section={currentSection} />
          </main>
        </TooltipProvider>
      )}
    </div>
  )
}
