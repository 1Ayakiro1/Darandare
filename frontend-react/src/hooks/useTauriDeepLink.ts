/**
 * Handles Tauri deep link URLs (e.g. OAuth callback com.aetheris.forum://auth/callback#...).
 * Navigates to /auth/callback with the same hash/query so AuthCallbackPage can set the session.
 */
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

declare global {
  interface Window {
    __TAURI__?: {
      deepLink?: {
        getCurrent: () => Promise<string[] | null>
        onOpenUrl: (handler: (urls: string[]) => void) => Promise<() => void>
      }
    }
  }
}

export function useTauriDeepLink() {
  const navigate = useNavigate()

  useEffect(() => {
    const deepLink = typeof window !== 'undefined' ? window.__TAURI__?.deepLink : undefined
    if (!deepLink) return

    const handleUrl = (url: string) => {
      // com.aetheris.forum://auth/callback#access_token=... or ...?...
      if (!url.includes('/auth/callback')) return
      const rest = url.replace(/^[^:]+:\/\/[^/]*/, '') // after scheme://host -> /auth/callback#... or ?...
      const path = rest.startsWith('/') ? rest.split('?')[0].split('#')[0] : '/auth/callback'
      const idxQuery = rest.indexOf('?')
      const idxHash = rest.indexOf('#')
      const search = idxQuery >= 0 ? rest.slice(idxQuery, idxHash >= 0 ? idxHash : undefined) : ''
      const hash = idxHash >= 0 ? rest.slice(idxHash) : ''
      navigate(`${path || '/auth/callback'}${search}${hash}`)
    }

    let unlisten: (() => void) | undefined

    deepLink.getCurrent().then((urls) => {
      if (urls?.length) handleUrl(urls[0])
    })

    deepLink.onOpenUrl((urls) => {
      if (urls?.length) handleUrl(urls[0])
    }).then((fn) => {
      unlisten = fn
    })

    return () => {
      unlisten?.()
    }
  }, [navigate])
}
