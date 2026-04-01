# Deployment Guide: Subscription Security Hardening

All code is written and ready. Follow these steps when Supabase is accessible.

## Step 1: Add New Supabase Secrets

Go to **Supabase Dashboard > Project Settings > Edge Functions > Secrets** and add:

| Secret | Value | Notes |
|--------|-------|-------|
| `RESEND_API_KEY` | Your key from [resend.com/api-keys](https://resend.com/api-keys) | Free tier: 3000 emails/month. Use test domain until you verify your domain. |
| `ALLOWED_ORIGIN` | `*` | Change to `https://yourdomain.com` when domain is purchased |
| `ENVIRONMENT` | `production` | **CRITICAL**: Must be `production` for live deployment. Use `development` only for test project. |
| `EMAIL_FROM` | `Darandare <onboarding@resend.dev>` | Change to `Darandare <noreply@yourdomain.com>` after verifying domain in Resend |

**Remove** (if previously set):
- `YOOKASSA_SKIP_IP_CHECK` — replaced by `ENVIRONMENT` guard

## Step 2: Enable pg_cron Extension

Go to **Supabase Dashboard > Database > Extensions** and enable `pg_cron`.

## Step 3: Apply Migrations

Apply in order via Supabase MCP or SQL Editor:

1. `009_security_infrastructure.sql` — new tables, functions, FK fix
2. `010_pg_cron_auto_expiry.sql` — cron schedules (apply AFTER enabling pg_cron)

## Step 4: Deploy Edge Functions

Deploy all 4 functions via Supabase MCP `deploy_edge_function`:

### create-payment
- **Source**: `supabase-edge-functions/create-payment/index.ts`
- **verify_jwt**: `true`

### yookassa-webhook
- **Source**: `supabase-edge-functions/yookassa-webhook/index.ts`
- **verify_jwt**: `false`

### get-subscription
- **Source**: `supabase-edge-functions/get-subscription/index.ts`
- **verify_jwt**: `true`

### admin-subscriptions (NEW)
- **Source**: `supabase-edge-functions/admin-subscriptions/index.ts`
- **verify_jwt**: `true`

## CORS: Where to Update Domain Later

When you purchase a domain, update `ALLOWED_ORIGIN` in Supabase Secrets to your domain.
All Edge Functions read it from `Deno.env.get('ALLOWED_ORIGIN')`.

**No code changes needed** — just update the secret.

## Resend: Domain Verification

1. Sign up at [resend.com](https://resend.com)
2. Get API key from Dashboard > API Keys
3. Initially emails can only be sent to your own email (test mode)
4. To send to any user: add and verify your domain in Resend > Domains
5. Update `EMAIL_FROM` secret to `Darandare <noreply@yourdomain.com>`

## What Changed (Summary)

### Security Fixes
- CORS: configurable origin instead of `*`
- IP whitelist: proper CIDR range checking (not prefix matching)
- ENVIRONMENT guard: replaces `YOOKASSA_SKIP_IP_CHECK`
- Rate limiting: PostgreSQL-based per-user limits
- Webhook deduplication: `webhook_events` table prevents double-processing
- Error handling: webhooks return 500 on DB errors (YooKassa retries)
- Payments FK: SET NULL instead of CASCADE (fiscal compliance)
- Pending payment dedup: prevents double-click double-charge

### New Features
- Audit logs: every subscription event recorded
- Auto-expiry: pg_cron runs hourly
- Email notifications: via Resend (payment confirmation, refund)
- Fallback payment verification: checks YooKassa API when webhook is late
- Admin panel: /admin/subscriptions page with extend/cancel/expire
- Server-side subscription check: `check_user_subscription()` SQL function for RLS
