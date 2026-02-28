-- 062: Allow users to read their own blog_subscriptions rows
-- Without this, getSubscribedBlogs() returns [] because RLS only allowed blog owners/editors to read.
-- Subscribing user must be able to SELECT their own subscription rows for the left-panel list.

CREATE POLICY "Users can read own blog_subscriptions"
  ON public.blog_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

COMMENT ON POLICY "Users can read own blog_subscriptions" ON public.blog_subscriptions IS
  'Subscribers can read their own rows so getSubscribedBlogs / left panel list works.';
