-- RPC to increment discussion views (e.g. when opening from list cache without refetching full discussion)

CREATE OR REPLACE FUNCTION public.increment_discussion_views(p_discussion_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE discussions SET views = COALESCE(views, 0) + 1 WHERE id = p_discussion_id;
$$;
