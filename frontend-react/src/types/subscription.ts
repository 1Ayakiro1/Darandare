export type BillingPeriod = 'month' | 'quarter' | 'year'
export type SubscriptionPlan = 'voyager'
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled'
export type PaymentStatus = 'pending' | 'succeeded' | 'canceled' | 'refunded'
export type PaymentProvider = 'yookassa' | 'platega'

export interface Subscription {
  id: string
  user_id: string
  plan: SubscriptionPlan
  billing_period: BillingPeriod
  status: SubscriptionStatus
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
  created_at: string
  source?: string
}

export interface Payment {
  id: string
  amount: number
  currency: string
  status: PaymentStatus
  billing_period: BillingPeriod
  description: string
  created_at: string
}

export interface SubscriptionWithPayments {
  subscription: Subscription | null
  payments: Payment[]
}

export interface CreatePaymentResponse {
  confirmation_url: string
  payment_id: string
}
