-- Let's completely recreate the policy for deleting
DROP POLICY IF EXISTS "Users can delete own blog subscription" ON public.blog_subscriptions;

CREATE POLICY "Users can delete own blog subscription"
  ON public.blog_subscriptions FOR DELETE
  USING (
    auth.uid() IS NOT NULL AND auth.uid() = user_id
  );

-- Double check we are not using 'auth.uid() = user_id' where 'user_id' might be ambiguous
-- The standard way is using the exact column reference

-- And also check the trigger again. Let's make it simpler.
CREATE OR REPLACE FUNCTION public.sync_blog_subscribers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.blogs
    SET subscribers_count = (
      SELECT count(*) FROM public.blog_subscriptions WHERE blog_id = OLD.blog_id
    )
    WHERE id = OLD.blog_id;
    RETURN OLD;
  ELSE
    UPDATE public.blogs
    SET subscribers_count = (
      SELECT count(*) FROM public.blog_subscriptions WHERE blog_id = NEW.blog_id
    )
    WHERE id = NEW.blog_id;
    RETURN NEW;
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
