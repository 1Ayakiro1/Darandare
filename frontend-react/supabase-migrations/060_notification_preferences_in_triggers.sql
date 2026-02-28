-- 060: Helper to read notification preference for a recipient; use in triggers to skip INSERT when disabled.
-- Triggers (comment, comment_reply, article_like, comment_like) check preference before inserting.
-- SECURITY DEFINER so triggers can read recipient's row regardless of session user.

CREATE OR REPLACE FUNCTION public.get_notification_preference(p_recipient_id uuid, p_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_val boolean;
BEGIN
  IF p_recipient_id IS NULL THEN
    RETURN true;
  END IF;
  SELECT CASE p_key
    WHEN 'comments' THEN np.push_comments
    WHEN 'reactions' THEN np.push_reactions
    WHEN 'add_to_collection' THEN np.push_add_to_collection
    ELSE true
  END INTO v_val
  FROM public.notification_preferences np
  WHERE np.user_id = p_recipient_id;
  -- No row = all enabled (default)
  IF v_val IS NULL THEN
    RETURN true;
  END IF;
  RETURN v_val;
END;
$$;

COMMENT ON FUNCTION public.get_notification_preference(uuid, text) IS 'Returns recipient preference for key (comments|reactions|add_to_collection). Used by notification triggers. No row = true.';

-- ---------------------------------------------------------------------------
-- 1. notify_on_article_comment: check push_comments before INSERT
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_article_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_article_author_id uuid;
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  SELECT a.author_id INTO v_article_author_id
  FROM public.articles a
  WHERE a.id = NEW.article_id;
  IF v_article_author_id IS NULL OR v_article_author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;
  IF NOT public.get_notification_preference(v_article_author_id, 'comments') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, comment_id, is_read)
  VALUES (v_article_author_id, 'comment', NEW.author_id, NEW.article_id, NEW.id, false);
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. notify_on_comment_reply: check push_comments before INSERT
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_comment_reply()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_parent_author_id uuid;
BEGIN
  IF NEW.parent_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT c.author_id INTO v_parent_author_id
  FROM public.comments c
  WHERE c.id = NEW.parent_id;
  IF v_parent_author_id IS NULL OR v_parent_author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;
  IF NOT public.get_notification_preference(v_parent_author_id, 'comments') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, comment_id, is_read)
  VALUES (v_parent_author_id, 'comment_reply', NEW.author_id, NEW.article_id, NEW.id, false);
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. notify_on_article_reaction: check push_reactions before INSERT
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_article_reaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_article_author_id uuid;
BEGIN
  SELECT a.author_id INTO v_article_author_id
  FROM public.articles a
  WHERE a.id = NEW.article_id;
  IF v_article_author_id IS NULL OR v_article_author_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  IF NOT public.get_notification_preference(v_article_author_id, 'reactions') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, is_read)
  VALUES (v_article_author_id, 'article_like', NEW.user_id, NEW.article_id, false);
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. notify_on_comment_reaction: check push_reactions before INSERT
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_comment_reaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comment_author_id uuid;
  v_article_id uuid;
BEGIN
  SELECT c.author_id, c.article_id INTO v_comment_author_id, v_article_id
  FROM public.comments c
  WHERE c.id = NEW.comment_id;
  IF v_comment_author_id IS NULL OR v_comment_author_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  IF NOT public.get_notification_preference(v_comment_author_id, 'reactions') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, comment_id, is_read)
  VALUES (v_comment_author_id, 'comment_like', NEW.user_id, v_article_id, NEW.comment_id, false);
  RETURN NEW;
END;
$$;
