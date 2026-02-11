-- Migration 010: Enable pg_cron and schedule auto-expiry
-- Requires pg_cron extension to be enabled in Supabase Dashboard first:
-- Dashboard > Database > Extensions > search "pg_cron" > Enable

CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule expire_subscriptions to run every hour at minute 0
SELECT cron.schedule(
  'expire-subscriptions-hourly',
  '0 * * * *',
  $$SELECT public.expire_subscriptions()$$
);

-- Schedule rate_limits cleanup daily at 03:00 UTC
SELECT cron.schedule(
  'cleanup-rate-limits-daily',
  '0 3 * * *',
  $$DELETE FROM public.rate_limits WHERE window_start < now() - interval '1 day'$$
);

-- Schedule webhook_events cleanup: remove events older than 30 days (weekly)
SELECT cron.schedule(
  'cleanup-webhook-events-weekly',
  '0 4 * * 0',
  $$DELETE FROM public.webhook_events WHERE processed_at < now() - interval '30 days'$$
);
