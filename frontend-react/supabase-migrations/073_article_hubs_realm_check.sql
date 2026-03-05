-- 073: Enforce realm consistency between articles and hubs via article_hubs.
-- Prevents linking an article in one realm to a hub in another realm.

CREATE OR REPLACE FUNCTION public.ensure_article_hub_realm_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_article_realm uuid;
  v_hub_realm uuid;
BEGIN
  SELECT realm_id INTO v_article_realm
  FROM public.articles
  WHERE id = NEW.article_id;

  SELECT realm_id INTO v_hub_realm
  FROM public.hubs
  WHERE id = NEW.hub_id;

  IF v_article_realm IS NULL THEN
    RAISE EXCEPTION 'Article % has no realm_id', NEW.article_id;
  END IF;

  IF v_hub_realm IS NULL THEN
    RAISE EXCEPTION 'Hub % has no realm_id', NEW.hub_id;
  END IF;

  IF v_article_realm IS DISTINCT FROM v_hub_realm THEN
    RAISE EXCEPTION
      'article_hubs realm mismatch: article % (realm %) vs hub % (realm %)',
      NEW.article_id,
      v_article_realm,
      NEW.hub_id,
      v_hub_realm;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ensure_article_hub_realm_match ON public.article_hubs;

CREATE TRIGGER trg_ensure_article_hub_realm_match
  BEFORE INSERT OR UPDATE ON public.article_hubs
  FOR EACH ROW
  EXECUTE FUNCTION public.ensure_article_hub_realm_match();

