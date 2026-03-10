-- 076: Remove hub "Diversity & Inclusion" (slug diversity-inclusion) from all realms.
-- Cleans user_hub_subscriptions, article_hubs, post_hubs, blog_hubs, then deletes the hub(s).

DO $$
DECLARE
  v_hub_id uuid;
BEGIN
  FOR v_hub_id IN SELECT id FROM public.hubs WHERE slug = 'diversity-inclusion'
  LOOP
    DELETE FROM public.user_hub_subscriptions WHERE hub_id = v_hub_id;
    DELETE FROM public.article_hubs WHERE hub_id = v_hub_id;
    DELETE FROM public.post_hubs WHERE hub_id = v_hub_id;
    DELETE FROM public.blog_hubs WHERE hub_id = v_hub_id;
    DELETE FROM public.hubs WHERE id = v_hub_id;
  END LOOP;
END $$;
