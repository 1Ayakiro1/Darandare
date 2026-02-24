-- 032: At most 3 hubs per article — data normalization + trigger
-- Normalize existing data first, then enforce limit via trigger.

-- 1. Normalize: for each article with more than 3 hub links, keep only 3 (by hub_id for determinism)
WITH ranked AS (
  SELECT article_id, hub_id,
         row_number() OVER (PARTITION BY article_id ORDER BY hub_id) AS rn
  FROM public.article_hubs
),
to_delete AS (
  SELECT article_id, hub_id FROM ranked WHERE rn > 3
)
DELETE FROM public.article_hubs ah
USING to_delete td
WHERE ah.article_id = td.article_id AND ah.hub_id = td.hub_id;

-- 2. Trigger function: raise if article would have more than 3 hubs
CREATE OR REPLACE FUNCTION public.check_article_hubs_max_3()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT count(*) INTO v_count FROM public.article_hubs WHERE article_id = NEW.article_id;
    IF v_count >= 3 THEN
      RAISE EXCEPTION 'At most 3 hubs per article'
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.article_id IS DISTINCT FROM OLD.article_id THEN
      SELECT count(*) INTO v_count FROM public.article_hubs WHERE article_id = NEW.article_id;
      IF v_count >= 3 THEN
        RAISE EXCEPTION 'At most 3 hubs per article'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.check_article_hubs_max_3() IS 'Enforce max 3 hubs per article on article_hubs insert/update';

-- 3. Trigger
DROP TRIGGER IF EXISTS trg_article_hubs_max_3 ON public.article_hubs;
CREATE TRIGGER trg_article_hubs_max_3
  BEFORE INSERT OR UPDATE ON public.article_hubs
  FOR EACH ROW
  EXECUTE FUNCTION public.check_article_hubs_max_3();
