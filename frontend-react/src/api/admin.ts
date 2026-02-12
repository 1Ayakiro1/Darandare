/**
 * Admin API — calls admin-subscriptions Edge Function
 */
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'

async function getAccessToken(): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session?.access_token) return session.access_token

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

async function invokeAdminFunction(
  method: string,
  body?: unknown,
  params?: Record<string, string>
): Promise<unknown> {
  const token = await getAccessToken()
  const query = params ? '?' + new URLSearchParams(params).toString() : ''

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-subscriptions${query}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    const errorMessage = data?.error || `Request failed with status ${response.status}`
    logger.error('Admin API error:', errorMessage)
    throw new Error(errorMessage)
  }

  return data
}

// Types
export interface AdminSubscription {
  id: string
  user_id: string
  plan: string
  billing_period: string
  status: string
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
  created_at: string
  updated_at: string
  source?: string
  profiles: {
    username: string
    avatar_url: string | null
    role: string
  }
}

export interface AdminListResponse {
  subscriptions: AdminSubscription[]
  total: number
  page: number
  limit: number
}

/**
 * List all subscriptions (admin only).
 */
export async function listSubscriptions(
  page = 1,
  search = '',
  limit = 20
): Promise<AdminListResponse> {
  const params: Record<string, string> = {
    page: String(page),
    limit: String(limit),
  }
  if (search) params.search = search

  const data = await invokeAdminFunction('GET', undefined, params)
  return data as AdminListResponse
}

/**
 * Extend a subscription by N days (admin only).
 */
export async function adminExtendSubscription(
  subscriptionId: string,
  days: number
): Promise<void> {
  await invokeAdminFunction('POST', {
    action: 'extend',
    subscription_id: subscriptionId,
    days,
  })
}

/**
 * Cancel a subscription (admin only). Sets cancel_at_period_end = true.
 */
export async function adminCancelSubscription(subscriptionId: string): Promise<void> {
  await invokeAdminFunction('POST', {
    action: 'cancel',
    subscription_id: subscriptionId,
  })
}

/**
 * Force-expire a subscription immediately (admin only).
 */
export async function adminExpireSubscription(subscriptionId: string): Promise<void> {
  await invokeAdminFunction('POST', {
    action: 'expire',
    subscription_id: subscriptionId,
  })
}
