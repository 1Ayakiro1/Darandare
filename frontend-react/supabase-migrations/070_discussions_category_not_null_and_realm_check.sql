-- 070: Enforce discussions.category_id NOT NULL and realm consistency with discussion_categories.
-- - Backfill existing discussions without category_id to realm-specific 'free-talk' channel
-- - Add (or replace) FK from discussions.category_id -> discussion_categories(id)
-- - Add NOT NULL constraint on discussions.category_id
-- - Add trigger to ensure discussions.realm_id matches discussion_categories.realm_id

DO $$
DECLARE
  v_missing integer;
BEGIN
  -- Backfill category_id for existing discussions:
  -- assign realm-specific 'free-talk' channel where category_id is NULL.
  UPDATE public.discussions d
  SET category_id = dc.id
  FROM public.discussion_categories dc
  WHERE d.category_id IS NULL
    AND dc.realm_id = d.realm_id
    AND dc.slug = 'free-talk';

  -- Verify that all discussions now have a category_id.
  SELECT COUNT(*) INTO v_missing
  FROM public.discussions
  WHERE category_id IS NULL;

  IF v_missing > 0 THEN
    RAISE EXCEPTION
      'Backfill for discussions.category_id failed: % rows still have NULL category_id. Ensure discussion_categories contain a ''free-talk'' channel per realm or fix data manually before re-running this migration.',
      v_missing;
  END IF;
END
$$;

-- Ensure a clean foreign key: drop any existing constraint and recreate.
ALTER TABLE public.discussions
  DROP CONSTRAINT IF EXISTS discussions_category_id_fkey;

ALTER TABLE public.discussions
  ADD CONSTRAINT discussions_category_id_fkey
  FOREIGN KEY (category_id) REFERENCES public.discussion_categories(id) ON DELETE RESTRICT;

-- Make category_id mandatory at the schema level.
ALTER TABLE public.discussions
  ALTER COLUMN category_id SET NOT NULL;

-- Trigger to enforce that discussions.realm_id matches the category's realm_id.
CREATE OR REPLACE FUNCTION public.ensure_discussion_category_realm_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category_realm_id uuid;
BEGIN
  IF NEW.category_id IS NULL THEN
    RAISE EXCEPTION 'category_id must not be null for discussions';
  END IF;

  SELECT realm_id INTO v_category_realm_id
  FROM public.discussion_categories
  WHERE id = NEW.category_id;

  IF v_category_realm_id IS NULL THEN
    RAISE EXCEPTION 'discussion_categories.realm_id not found for category %', NEW.category_id;
  END IF;

  IF NEW.realm_id IS DISTINCT FROM v_category_realm_id THEN
    RAISE EXCEPTION
      'discussion.realm_id (%) does not match discussion_categories.realm_id (%) for category %',
      NEW.realm_id,
      v_category_realm_id,
      NEW.category_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ensure_discussion_category_realm_match ON public.discussions;
CREATE TRIGGER trg_ensure_discussion_category_realm_match
  BEFORE INSERT OR UPDATE ON public.discussions
  FOR EACH ROW
  EXECUTE FUNCTION public.ensure_discussion_category_realm_match();

