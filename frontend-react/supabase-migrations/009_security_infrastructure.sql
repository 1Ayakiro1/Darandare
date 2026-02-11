-- Migration 009: Security infrastructure for subscription system
-- Tables: webhook_events, subscription_audit_logs, rate_limits
-- Functions: check_user_subscription, expire_subscriptions, rate_limit_check
-- ALTER: payments FK to SET NULL for fiscal compliance

-- ============================================================
-- 1. Webhook events table (deduplication)
-- ============================================================
CREATE TABLE public.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  yookassa_object_id text NOT NULL,
  raw_payload jsonb DEFAULT '{}',
  processed_at timestamptz NOT NULL DEFAULT now()
);

-- Composite unique: same object can have different event types
CREATE UNIQUE INDEX idx_webhook_events_dedup
  ON public.webhook_events (yookassa_object_id, event_type);

CREATE INDEX idx_webhook_events_processed_at
  ON public.webhook_events (processed_at);

COMMENT ON TABLE public.webhook_events IS 'Tracks processed webhook events from YooKassa for deduplication.';
COMMENT ON COLUMN public.webhook_events.yookassa_object_id IS 'YooKassa object ID (payment or refund ID).';

-- RLS: only service_role can access
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage webhook_events"
  ON public.webhook_events FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================
-- 2. Subscription audit logs table
-- ============================================================
CREATE TABLE public.subscription_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN (
    'payment_created', 'activated', 'renewed', 'cancelled',
    'reactivated', 'expired', 'refunded',
    'admin_extended', 'admin_cancelled', 'admin_expired'
  )),
  actor_type text NOT NULL CHECK (actor_type IN ('system', 'user', 'admin', 'webhook')),
  actor_id text,
  details jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_user_id ON public.subscription_audit_logs(user_id);
CREATE INDEX idx_audit_logs_subscription_id ON public.subscription_audit_logs(subscription_id);
CREATE INDEX idx_audit_logs_action ON public.subscription_audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON public.subscription_audit_logs(created_at);

COMMENT ON TABLE public.subscription_audit_logs IS 'Detailed audit trail of every subscription lifecycle event.';

-- RLS: admins can read, service_role can write
ALTER TABLE public.subscription_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage audit_logs"
  ON public.subscription_audit_logs FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Admins can view audit_logs"
  ON public.subscription_audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND role IN ('admin', 'super_admin')
    )
  );

-- ============================================================
-- 3. Rate limits table
-- ============================================================
CREATE TABLE public.rate_limits (
  key text PRIMARY KEY,
  request_count integer NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.rate_limits IS 'Simple rate limiting counters per key (user:action).';

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage rate_limits"
  ON public.rate_limits FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================
-- 4. Function: check_user_subscription
-- ============================================================
CREATE OR REPLACE FUNCTION public.check_user_subscription(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = p_user_id
      AND status = 'active'
      AND current_period_end > now()
  );
$$;

COMMENT ON FUNCTION public.check_user_subscription(uuid) IS
  'Returns true if user has an active, non-expired subscription. Use in RLS policies and Edge Functions.';

-- ============================================================
-- 5. Function: expire_subscriptions (cron target)
-- ============================================================
CREATE OR REPLACE FUNCTION public.expire_subscriptions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  expired_count integer;
  rec RECORD;
BEGIN
  -- First, find subscriptions to expire
  FOR rec IN
    SELECT id, user_id
    FROM public.subscriptions
    WHERE status = 'active'
      AND current_period_end <= now()
  LOOP
    -- Update status
    UPDATE public.subscriptions
    SET status = 'expired', updated_at = now()
    WHERE id = rec.id;

    -- Insert audit log
    INSERT INTO public.subscription_audit_logs
      (user_id, subscription_id, action, actor_type, details)
    VALUES
      (rec.user_id, rec.id, 'expired', 'system',
       jsonb_build_object('reason', 'period_ended', 'expired_at', now()::text));
  END LOOP;

  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$;

COMMENT ON FUNCTION public.expire_subscriptions() IS
  'Marks active subscriptions as expired when current_period_end has passed. Called by pg_cron every hour.';

-- ============================================================
-- 6. Function: rate_limit_check
-- ============================================================
CREATE OR REPLACE FUNCTION public.rate_limit_check(
  p_key text,
  p_max_requests integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_window_start timestamptz;
  v_count integer;
BEGIN
  -- Clean up old entries (older than 2x window to prevent bloat)
  DELETE FROM public.rate_limits
  WHERE window_start < now() - (p_window_seconds * 2) * interval '1 second';

  -- Try to get existing rate limit entry
  SELECT request_count, window_start
  INTO v_count, v_window_start
  FROM public.rate_limits
  WHERE key = p_key
  FOR UPDATE;

  IF NOT FOUND THEN
    -- First request in this window
    INSERT INTO public.rate_limits (key, request_count, window_start)
    VALUES (p_key, 1, now());
    RETURN true;
  END IF;

  -- Check if window has expired
  IF v_window_start < now() - p_window_seconds * interval '1 second' THEN
    -- Reset window
    UPDATE public.rate_limits
    SET request_count = 1, window_start = now()
    WHERE key = p_key;
    RETURN true;
  END IF;

  -- Window still active — check count
  IF v_count >= p_max_requests THEN
    RETURN false; -- rate limited
  END IF;

  -- Increment counter
  UPDATE public.rate_limits
  SET request_count = request_count + 1
  WHERE key = p_key;

  RETURN true;
END;
$$;

COMMENT ON FUNCTION public.rate_limit_check(text, integer, integer) IS
  'Rate limiter: returns true if allowed, false if rate limited. Args: key, max_requests, window_seconds.';

-- ============================================================
-- 7. ALTER payments: CASCADE -> SET NULL for fiscal compliance
-- ============================================================
ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_user_id_fkey;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Make user_id nullable (required for SET NULL)
ALTER TABLE public.payments ALTER COLUMN user_id DROP NOT NULL;
