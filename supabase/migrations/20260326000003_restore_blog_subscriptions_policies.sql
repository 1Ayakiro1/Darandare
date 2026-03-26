DROP POLICY IF EXISTS "Users can delete own blog subscription" ON public.blog_subscriptions;

CREATE POLICY "Users can delete own blog subscription"
  ON public.blog_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

-- Also fix insert policy since it might have been dropped by CASCADE
DROP POLICY IF EXISTS "Users can insert own blog subscription" ON public.blog_subscriptions;
CREATE POLICY "Users can insert own blog subscription"
  ON public.blog_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Make sure they can read their own
DROP POLICY IF EXISTS "Users can read own blog_subscriptions" ON public.blog_subscriptions;
CREATE POLICY "Users can read own blog_subscriptions"
  ON public.blog_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
