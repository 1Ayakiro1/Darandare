/**
 * Subscription API — calls Edge Functions for subscription management
 */
import { supabase } from '@/lib/supabase'
import type {
  BillingPeriod,
  CreatePaymentResponse,
  PaymentProvider,
  SubscriptionWithPayments,
} from '@/types/subscription'
import { logger } from '@/lib/logger'

/**
 * Get the current access token, waiting for session restore if needed.
 */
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

/**
 * Invoke an Edge Function with auth header.
 */
async function invokeEdgeFunction(
  functionName: string,
  method: string,
  body?: unknown,
  params?: Record<string, string>
): Promise<unknown> {
  const token = await getAccessToken()
  const query = params ? '?' + new URLSearchParams(params).toString() : ''

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${functionName}${query}`,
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
    logger.error(`Edge Function ${functionName} error:`, errorMessage)
    throw new Error(errorMessage)
  }

  return data
}

/**
 * Create a payment for a subscription plan.
 * Returns the YooKassa confirmation URL to redirect the user to.
 */
export async function createPayment(
  plan: 'voyager',
  billingPeriod: BillingPeriod,
  returnUrl: string
): Promise<CreatePaymentResponse> {
  const data = await invokeEdgeFunction('create-payment', 'POST', {
    plan,
    billing_period: billingPeriod,
    return_url: returnUrl,
  })

  return data as CreatePaymentResponse
}

/**
 * Create a payment via Platega payment provider.
 * Returns the Platega payment page URL to redirect the user to.
 */
export async function createPaymentPlatega(
  plan: 'voyager',
  billingPeriod: BillingPeriod,
  returnUrl: string
): Promise<CreatePaymentResponse> {
  const data = await invokeEdgeFunction('create-payment-platega', 'POST', {
    plan,
    billing_period: billingPeriod,
    return_url: returnUrl,
  })

  return data as CreatePaymentResponse
}

/**
 * Create a payment with the specified provider.
 */
export async function createPaymentWithProvider(
  plan: 'voyager',
  billingPeriod: BillingPeriod,
  returnUrl: string,
  provider: PaymentProvider
): Promise<CreatePaymentResponse> {
  if (provider === 'platega') {
    return createPaymentPlatega(plan, billingPeriod, returnUrl)
  }
  return createPayment(plan, billingPeriod, returnUrl)
}

/**
 * Get current subscription and payment history.
 * Optionally verify a specific payment via YooKassa API fallback
 * (for cases when webhook hasn't arrived yet).
 */
export async function getSubscription(
  verifyPaymentId?: string
): Promise<SubscriptionWithPayments> {
  const params = verifyPaymentId ? { verify_payment: verifyPaymentId } : undefined
  const data = await invokeEdgeFunction('get-subscription', 'GET', undefined, params)
  return data as SubscriptionWithPayments
}

/**
 * Cancel subscription at the end of the current billing period.
 */
export async function cancelSubscription(): Promise<void> {
  await invokeEdgeFunction('get-subscription', 'POST', { action: 'cancel' })
}

/**
 * Reactivate a subscription that was set to cancel.
 */
export async function reactivateSubscription(): Promise<void> {
  await invokeEdgeFunction('get-subscription', 'POST', { action: 'reactivate' })
}
