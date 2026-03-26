-- Drop the trigger explicitly first
DROP TRIGGER IF EXISTS trg_sync_blog_subscribers_count ON public.blog_subscriptions;

-- Then redefine the function
CREATE OR REPLACE FUNCTION public.sync_blog_subscribers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_blog_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_blog_id := OLD.blog_id;
  ELSE
    v_blog_id := NEW.blog_id;
  END IF;
  
  -- Use coalesce and safe cast
  UPDATE public.blogs
  SET subscribers_count = COALESCE((
    SELECT count(*)::bigint 
    FROM public.blog_subscriptions 
    WHERE blog_id = v_blog_id
  ), 0)
  WHERE id = v_blog_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Recreate the trigger
CREATE TRIGGER trg_sync_blog_subscribers_count
  AFTER INSERT OR DELETE ON public.blog_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_blog_subscribers_count();

-- And let's check the DELETE policy again to be absolutely sure
DROP POLICY IF EXISTS "Users can delete own blog subscription" ON public.blog_subscriptions;
CREATE POLICY "Users can delete own blog subscription"
  ON public.blog_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
