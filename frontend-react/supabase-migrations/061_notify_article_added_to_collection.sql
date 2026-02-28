-- 061: Notify article author when someone adds their article to a collection.
-- Trigger on collection_articles INSERT. Recipient = article author; actor = collection owner.
-- Skips when author adds own article to own collection. Respects push_add_to_collection preference.

CREATE OR REPLACE FUNCTION public.notify_on_article_added_to_collection()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_article_author_id uuid;
  v_collection_owner_id uuid;
BEGIN
  SELECT a.author_id INTO v_article_author_id
  FROM public.articles a
  WHERE a.id = NEW.article_id;
  SELECT c.owner_id INTO v_collection_owner_id
  FROM public.collections c
  WHERE c.id = NEW.collection_id;
  IF v_article_author_id IS NULL OR v_collection_owner_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF v_article_author_id = v_collection_owner_id THEN
    RETURN NEW;
  END IF;
  IF NOT public.get_notification_preference(v_article_author_id, 'add_to_collection') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, is_read)
  VALUES (v_article_author_id, 'article_added_to_collection', v_collection_owner_id, NEW.article_id, false);
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.notify_on_article_added_to_collection() IS 'After INSERT on collection_articles: notify article author (unless self). Uses push_add_to_collection preference.';

DROP TRIGGER IF EXISTS trg_notify_on_article_added_to_collection ON public.collection_articles;
CREATE TRIGGER trg_notify_on_article_added_to_collection
  AFTER INSERT ON public.collection_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_article_added_to_collection();
