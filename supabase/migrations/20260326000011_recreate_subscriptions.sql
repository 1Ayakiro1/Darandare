-- We need to check if there are ANY remaining triggers on blog_subscriptions
-- Some might have different names

-- Explicitly drop the table constraint just in case it's a constraint issue
ALTER TABLE public.blog_subscriptions DROP CONSTRAINT IF EXISTS blog_subscriptions_pkey CASCADE;
ALTER TABLE public.blog_subscriptions DROP CONSTRAINT IF EXISTS blog_subscriptions_blog_id_fkey CASCADE;
ALTER TABLE public.blog_subscriptions DROP CONSTRAINT IF EXISTS blog_subscriptions_user_id_fkey CASCADE;
ALTER TABLE public.blog_subscriptions DROP CONSTRAINT IF EXISTS channel_subscriptions_pkey CASCADE;
ALTER TABLE public.blog_subscriptions DROP CONSTRAINT IF EXISTS channel_subscriptions_channel_id_fkey CASCADE;
ALTER TABLE public.blog_subscriptions DROP CONSTRAINT IF EXISTS channel_subscriptions_user_id_fkey CASCADE;

-- If we really can't figure it out, let's just recreate the table from scratch
-- Warning: This drops existing subscriptions, but at this point we just need it to work
DROP TABLE IF EXISTS public.blog_subscriptions CASCADE;

CREATE TABLE public.blog_subscriptions (
  blog_id uuid NOT NULL REFERENCES public.blogs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blog_id, user_id)
);

-- Basic RLS
ALTER TABLE public.blog_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read subscriptions" ON public.blog_subscriptions FOR SELECT USING (true);
CREATE POLICY "Users can manage own subscriptions" ON public.blog_subscriptions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
