/**
 * Tauri environment detection and APIs.
 * In Tauri 2, __TAURI__ is injected in the webview; in some builds it may be available only after a tick.
 * We also detect Tauri by origin so redirect URL is correct even if __TAURI__ is not yet present.
 */

declare global {
  interface Window {
    __TAURI__?: {
      deepLink?: {
        getCurrent: () => Promise<string[] | null>
        onOpenUrl: (handler: (urls: string[]) => void) => Promise<() => void>
      }
      opener?: {
        openUrl: (url: string) => Promise<void>
      }
    }
  }
}

/**
 * True when the page is loaded in a Tauri webview (origin is tauri:// or asset.localhost).
 * Use this for redirect URL so Supabase gets a valid http(s) URL instead of tauri:// (which would fall back to supabase.co).
 */
export function isTauriLikeOrigin(): boolean {
  if (typeof window === 'undefined') return false
  const o = window.location.origin
  return o.startsWith('tauri://') || o.includes('asset.localhost')
}

/**
 * Checks if the app is running in Tauri (desktop) environment.
 * Uses __TAURI__ when present; fallback: origin is Tauri-like (tauri:// or asset.localhost).
 */
export function isTauriApp(): boolean {
  if (typeof window === 'undefined') return false
  if (typeof window.__TAURI__ !== 'undefined') return true
  return isTauriLikeOrigin()
}

/**
 * Opens a URL in the system's default browser (Tauri only).
 * Returns true if successfully opened, false otherwise.
 */
export async function openInSystemBrowser(url: string): Promise<boolean> {
  if (!isTauriApp() || !window.__TAURI__?.opener?.openUrl) {
    return false
  }
  try {
    await window.__TAURI__.opener.openUrl(url)
    return true
  } catch (error) {
    console.error('Failed to open URL in system browser:', error)
    return false
  }
}

/**
 * Gets the OAuth redirect URL for the current environment.
 * - In Tauri (or Tauri-like origin): uses VITE_FRONTEND_URL so Supabase redirects to our page, not supabase.co
 * - In web: uses current origin
 */
export function getOAuthRedirectOrigin(): string {
  if (typeof window === 'undefined') return ''
  const inTauri = isTauriApp() || isTauriLikeOrigin()
  if (inTauri) {
    // In Tauri webview origin is tauri:// or asset.localhost — Supabase rejects it and redirects to supabase.co.
    // We MUST pass a real http(s) URL from env so user returns to our desktop-callback page.
    const envUrl = import.meta.env.VITE_FRONTEND_URL
    if (!envUrl || typeof envUrl !== 'string') {
      throw new Error(
        'VITE_FRONTEND_URL is required for Tauri OAuth. ' +
        'Set it in frontend-react/.env (e.g. http://localhost:5173 or your site URL) and rebuild the app.'
      )
    }
    const url = String(envUrl).trim()
    if (!/^https?:\/\//.test(url)) {
      throw new Error(
        `VITE_FRONTEND_URL must be http(s) URL, got: ${url}. Example: http://localhost:5173`
      )
    }
    if (url.includes('tauri://') || url.includes('asset.localhost')) {
      throw new Error(
        `VITE_FRONTEND_URL cannot be Tauri internal URL. Use http://localhost:5173 or your production domain.`
      )
    }
    return url.replace(/\/$/, '')
  }
  return window.location.origin
}
