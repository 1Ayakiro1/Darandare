/**
 * Sessions API — calls the manage-sessions Edge Function
 */
import { supabase } from '@/lib/supabase'

export interface SessionInfo {
  id: string
  device: string
  platform: 'desktop' | 'mobile' | 'tablet'
  browser: string
  ip: string
  created_at: string
  refreshed_at: string | null
  is_current: boolean
}

/**
 * Get the current access token, waiting for session restore if needed.
 */
async function getAccessToken(): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session?.access_token) return session.access_token

  // Session may still be restoring — wait for the first auth state change
  return new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => {
      sub.unsubscribe()
      reject(new Error('Auth session not available'))
    }, 5000)

    const {
      data: { subscription: sub },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        clearTimeout(timeout)
        sub.unsubscribe()
        resolve(session.access_token)
      }
    })
  })
}

/**
 * Invoke the Edge Function with explicit auth header.
 */
async function invokeManageSessions(
  method: string,
  params?: Record<string, string>
): Promise<unknown> {
  const token = await getAccessToken()

  const query = params ? '?' + new URLSearchParams(params).toString() : ''

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-sessions${query}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
    }
  )

  const data = await response.json()

  if (!response.ok) {
    // 404 on DELETE means the session was already removed — treat as success
    if (method === 'DELETE' && response.status === 404) {
      return data
    }
    throw new Error(data?.error || `Request failed with status ${response.status}`)
  }

  return data
}

/**
 * Fetch all active sessions for the authenticated user.
 */
export async function fetchSessions(): Promise<SessionInfo[]> {
  const data = (await invokeManageSessions('GET')) as { sessions: SessionInfo[] }
  return data.sessions ?? []
}

/**
 * Revoke a specific session by ID.
 */
export async function revokeSession(sessionId: string): Promise<void> {
  await invokeManageSessions('DELETE', { session_id: sessionId })
}

/**
 * Revoke all sessions except the current one.
 */
export async function revokeOtherSessions(): Promise<void> {
  await invokeManageSessions('DELETE', { scope: 'others' })
}
