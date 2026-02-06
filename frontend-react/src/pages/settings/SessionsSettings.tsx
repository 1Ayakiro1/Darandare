import { useState } from 'react'
import {
  CalendarClock,
  Laptop,
  Loader2,
  LogOut,
  MapPin,
  Shield,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'

type SessionItem = {
  id: string
  device: string
  platform: 'desktop' | 'mobile'
  browser: string
  location: string
  ip: string
  lastActive: string
  current: boolean
}

const DEFAULT_SESSIONS: (t: (key: string, params?: Record<string, string | number>) => string) => SessionItem[] = (t) => [
  {
    id: 'session-1',
    device: 'MacBook Pro',
    platform: 'desktop',
    browser: 'Arc 1.38 · macOS 15.1',
    location: 'Valencia, Spain',
    ip: '193.42.12.18',
    lastActive: t('settings.sessions.activeNow'),
    current: true,
  },
  {
    id: 'session-2',
    device: 'iPhone 15 Pro',
    platform: 'mobile',
    browser: 'Aetheris iOS',
    location: 'Barcelona, Spain',
    ip: '82.19.44.21',
    lastActive: t('settings.sessions.hoursAgo', { hours: 2 }),
    current: false,
  },
  {
    id: 'session-3',
    device: 'Surface Laptop',
    platform: 'desktop',
    browser: 'Edge 130 · Windows 11',
    location: 'Berlin, Germany',
    ip: '91.202.17.55',
    lastActive: `${t('settings.sessions.yesterday')} ${t('settings.sessions.at')} 22:17`,
    current: false,
  },
]

export function SessionsSettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [sessions, setSessions] = useState<SessionItem[]>(DEFAULT_SESSIONS(t))
  const [signingOutId, setSigningOutId] = useState<string | null>(null)

  const handleSignOut = async (sessionId: string) => {
    setSigningOutId(sessionId)
    await new Promise((resolve) => setTimeout(resolve, 600))
    setSessions((prev) => prev.filter((session) => session.id !== sessionId))
    setSigningOutId(null)
    toast({
      title: t('settings.sessions.sessionRevoked'),
      description: t('settings.sessions.sessionRevokedDescription'),
    })
  }

  const handleSignOutOthers = async () => {
    setSigningOutId('all')
    await new Promise((resolve) => setTimeout(resolve, 700))
    setSessions((prev) => prev.filter((session) => session.current))
    setSigningOutId(null)
    toast({
      title: t('settings.sessions.otherSessionsSignedOut'),
      description: t('settings.sessions.otherSessionsSignedOutDescription'),
    })
  }

  return (
    <div className="space-y-6">
      <SettingsSection
        title={t('settings.sessions.title')}
        description={t('settings.sessions.description')}
      >
        <div className="space-y-3">
          {sessions.map((session) => {
            const Icon = session.platform === 'mobile' ? Smartphone : Laptop
            return (
              <div
                key={session.id}
                className="flex flex-col gap-3 rounded-lg border border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm font-medium">{session.device}</span>
                    {session.current && (
                      <Badge variant="secondary" className="text-[10px] gap-1">
                        <ShieldCheck className="h-3 w-3" />
                        {t('settings.sessions.currentSession')}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <LogOut className="h-3 w-3" />
                      {session.browser}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {session.location}
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Shield className="h-3 w-3" />
                      {session.ip}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" />
                      {session.lastActive}
                    </span>
                  </div>
                </div>

                {!session.current && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 w-full sm:w-auto"
                    onClick={() => handleSignOut(session.id)}
                    disabled={signingOutId === session.id || signingOutId === 'all'}
                  >
                    {signingOutId === session.id ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {t('settings.sessions.signingOut')}
                      </>
                    ) : (
                      <>
                        <LogOut className="h-3.5 w-3.5" />
                        {t('accountSheet.signOut')}
                      </>
                    )}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      </SettingsSection>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-border/50 bg-muted/20 p-4">
        <div className="space-y-1">
          <p className="text-sm font-medium">{t('settings.sessions.secureAccount')}</p>
          <p className="text-xs text-muted-foreground">
            {t('settings.sessions.secureAccountDescription')}
          </p>
        </div>
        <Button
          variant="destructive"
          size="sm"
          className="gap-2 shrink-0"
          onClick={handleSignOutOthers}
          disabled={signingOutId === 'all' || sessions.length <= 1}
        >
          {signingOutId === 'all' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t('settings.sessions.signingOut')}
            </>
          ) : (
            <>
              <Shield className="h-3.5 w-3.5" />
              {t('settings.sessions.signOutOtherSessions')}
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
