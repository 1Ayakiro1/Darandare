-- Let's completely remove the trigger for counting subscribers first to see if that's the culprit
DROP TRIGGER IF EXISTS trg_sync_blog_subscribers_count ON public.blog_subscriptions;
DROP FUNCTION IF EXISTS public.sync_blog_subscribers_count();

-- And double check the RLS policy
DROP POLICY IF EXISTS "Users can delete own blog subscription" ON public.blog_subscriptions;
CREATE POLICY "Users can delete own blog subscription"
  ON public.blog_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
