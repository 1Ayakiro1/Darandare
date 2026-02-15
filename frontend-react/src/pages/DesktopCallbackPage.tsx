/**
 * Intermediate OAuth callback for desktop (Tauri) flow.
 * Supabase redirects the system browser here; we redirect to the app via custom scheme
 * so the Tauri app receives the tokens. Fallback link lets user open the app by click.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ExternalLink, AlertCircle, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Helmet } from 'react-helmet-async'

const DEEP_LINK_SCHEME = 'com.aetheris.forum://auth/callback'

export default function DesktopCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [attempted, setAttempted] = useState(false)
  const hash = typeof window !== 'undefined' ? window.location.hash : ''

  const { deepLinkUrl, error } = useMemo(() => {
    const hashParams = new URLSearchParams(hash.substring(1))
    const err = hashParams.get('error') || searchParams.get('error')
    const errDesc = hashParams.get('error_description') || searchParams.get('error_description')
    if (err) {
      return { deepLinkUrl: null, error: errDesc || err }
    }
    // Передаём токены в query: на части ОС/браузеров hash не доходит до приложения по custom scheme
    const accessToken = hashParams.get('access_token')
    const refreshToken = hashParams.get('refresh_token')
    if (accessToken) {
      const q = new URLSearchParams()
      q.set('access_token', accessToken)
      if (refreshToken) q.set('refresh_token', refreshToken)
      return { deepLinkUrl: `${DEEP_LINK_SCHEME}?${q.toString()}`, error: null }
    }
    const fullHash = hash ? `#${hash.replace(/^#/, '')}` : ''
    return { deepLinkUrl: `${DEEP_LINK_SCHEME}${fullHash}`, error: null }
  }, [hash, searchParams])

  useEffect(() => {
    if (error || !deepLinkUrl || attempted) return
    setAttempted(true)
    // Попытка автоматического открытия через JavaScript (не всегда срабатывает)
    window.location.href = deepLinkUrl
  }, [deepLinkUrl, error, attempted])

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-10 w-10" />
            <h2 className="text-xl font-semibold">Ошибка входа</h2>
          </div>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button asChild>
            <Link to="/auth">Вернуться к входу</Link>
          </Button>
        </div>
      </div>
    )
  }

  const continueInBrowser = () => {
    navigate(`/auth/callback${hash ? hash : ''}`, { replace: true })
  }

  return (
    <>
      {deepLinkUrl && (
        <Helmet>
          {/* Meta refresh для автоматического открытия deep link (работает в большинстве браузеров) */}
          <meta httpEquiv="refresh" content={`0;url=${deepLinkUrl}`} />
        </Helmet>
      )}
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-6 text-center max-w-md">
          <p className="text-muted-foreground">
            Открываем приложение Aetheris…
          </p>
          {deepLinkUrl && (
            <div className="flex flex-col gap-4 w-full">
              <p className="text-sm text-muted-foreground">
                Убедитесь, что приложение Aetheris установлено и запущено. Затем нажмите кнопку ниже — приложение откроется и завершит вход.
              </p>
              <Button asChild size="lg" className="w-full">
                <a href={deepLinkUrl} className="inline-flex items-center justify-center gap-2">
                  <ExternalLink className="h-4 w-4" />
                  Открыть в приложении
                </a>
              </Button>
              <Button variant="outline" size="lg" className="w-full" onClick={continueInBrowser}>
                <Globe className="h-4 w-4" />
                Продолжить в браузере
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
