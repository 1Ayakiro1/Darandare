-- 035: Keep posts.comments_count in sync when post_comments are inserted/deleted.
CREATE OR REPLACE FUNCTION public.sync_posts_comments_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_id uuid;
  v_count int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_post_id := OLD.post_id;
  ELSE
    v_post_id := NEW.post_id;
  END IF;

  SELECT count(*)::int INTO v_count
  FROM public.post_comments
  WHERE post_id = v_post_id;

  UPDATE public.posts
  SET comments_count = v_count
  WHERE id = v_post_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_posts_comments_count ON public.post_comments;
CREATE TRIGGER trg_sync_posts_comments_count
  AFTER INSERT OR DELETE ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_posts_comments_count();

-- Backfill current counts
UPDATE public.posts p
SET comments_count = (
  SELECT count(*)::int FROM public.post_comments c WHERE c.post_id = p.id
);
