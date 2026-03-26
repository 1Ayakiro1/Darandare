-- Drop the insert trigger that checks bans
DROP TRIGGER IF EXISTS trg_blog_subscriptions_check_banned ON public.blog_subscriptions;
DROP FUNCTION IF EXISTS public.check_blog_subscription_not_banned();

-- Make sure the INSERT policy is correct and simple
DROP POLICY IF EXISTS "Users can insert own blog subscription" ON public.blog_subscriptions;
CREATE POLICY "Users can insert own blog subscription"
  ON public.blog_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
