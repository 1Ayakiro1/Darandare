-- Add source column to subscriptions to distinguish payment vs admin-granted subscriptions
-- Values: 'payment' (default, real purchases), 'admin_grant' (manually created by admin), 'promo' (promotional)
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'payment';

-- Comment for documentation
COMMENT ON COLUMN public.subscriptions.source IS 'Origin of the subscription: payment, admin_grant, or promo';
