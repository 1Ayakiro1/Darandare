-- Let's re-enable RLS but give everyone full access for a moment just to test
ALTER TABLE public.blog_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_blog_subscriptions" ON public.blog_subscriptions;
CREATE POLICY "allow_all_blog_subscriptions"
  ON public.blog_subscriptions
  FOR ALL
  USING (true)
  WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
