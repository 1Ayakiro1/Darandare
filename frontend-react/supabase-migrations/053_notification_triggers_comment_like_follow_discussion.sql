-- 053: Notification triggers for comment, comment_reply, article_like, comment_like, follow, post_comment, post_reaction, discussion_reply.
-- Table public.notifications is assumed to have: user_id, type, actor_id, article_id, comment_id, post_id, is_read (and optionally discussion_id, realm_id).
-- Add discussion_id if missing for discussion_reply notifications.
--
-- Drop legacy notification triggers if present (from older DB setups not in this repo) to avoid duplicate notifications.
DROP TRIGGER IF EXISTS trg_comment_notification ON public.comments;
DROP TRIGGER IF EXISTS trg_article_like_notification ON public.article_reactions;
DROP TRIGGER IF EXISTS trg_comment_like_notification ON public.comment_reactions;
DROP TRIGGER IF EXISTS trg_follow_notification ON public.follows;
DROP TRIGGER IF EXISTS tr_notify_post_comment ON public.post_comments;
DROP TRIGGER IF EXISTS tr_notify_post_reaction ON public.post_reactions;
DROP TRIGGER IF EXISTS tr_notify_discussion_reply ON public.discussion_replies;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'discussion_id'
  ) THEN
    ALTER TABLE public.notifications
      ADD COLUMN discussion_id uuid REFERENCES public.discussions(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_notifications_discussion_id ON public.notifications(discussion_id) WHERE discussion_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 1. comment: new top-level comment on article → notify article author (unless self)
--    (Replies are handled by comment_reply; we skip them here to avoid double notify.)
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
    RETURN NEW;  /* reply → only comment_reply trigger will run */
  END IF;
  SELECT a.author_id INTO v_article_author_id
  FROM public.articles a
  WHERE a.id = NEW.article_id;
  IF v_article_author_id IS NULL OR v_article_author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, comment_id, is_read)
  VALUES (v_article_author_id, 'comment', NEW.author_id, NEW.article_id, NEW.id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_article_comment ON public.comments;
CREATE TRIGGER trg_notify_on_article_comment
  AFTER INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_article_comment();

-- ---------------------------------------------------------------------------
-- 2. comment_reply: new reply to comment → notify parent comment author (unless self)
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
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, comment_id, is_read)
  VALUES (v_parent_author_id, 'comment_reply', NEW.author_id, NEW.article_id, NEW.id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_comment_reply ON public.comments;
CREATE TRIGGER trg_notify_on_comment_reply
  AFTER INSERT ON public.comments
  FOR EACH ROW
  WHEN (NEW.parent_id IS NOT NULL)
  EXECUTE FUNCTION public.notify_on_comment_reply();

-- ---------------------------------------------------------------------------
-- 3. article_like: new reaction on article → notify article author (unless self)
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
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, is_read)
  VALUES (v_article_author_id, 'article_like', NEW.user_id, NEW.article_id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_article_reaction ON public.article_reactions;
CREATE TRIGGER trg_notify_on_article_reaction
  AFTER INSERT ON public.article_reactions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_article_reaction();

-- ---------------------------------------------------------------------------
-- 4. comment_like: new reaction on comment → notify comment author (unless self)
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
  INSERT INTO public.notifications (user_id, type, actor_id, article_id, comment_id, is_read)
  VALUES (v_comment_author_id, 'comment_like', NEW.user_id, v_article_id, NEW.comment_id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_comment_reaction ON public.comment_reactions;
CREATE TRIGGER trg_notify_on_comment_reaction
  AFTER INSERT ON public.comment_reactions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_comment_reaction();

-- ---------------------------------------------------------------------------
-- 5. follow: new follow → notify the user who was followed (following_id)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, actor_id, is_read)
  VALUES (NEW.following_id, 'follow', NEW.follower_id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_follow ON public.follows;
CREATE TRIGGER trg_notify_on_follow
  AFTER INSERT ON public.follows
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_follow();

-- ---------------------------------------------------------------------------
-- 6. post_comment: new comment on post → notify post author (unless self)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_post_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_author_id uuid;
BEGIN
  SELECT p.author_id INTO v_post_author_id
  FROM public.posts p
  WHERE p.id = NEW.post_id;
  IF v_post_author_id IS NULL OR v_post_author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, post_id, is_read)
  VALUES (v_post_author_id, 'post_comment', NEW.author_id, NEW.post_id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_post_comment ON public.post_comments;
CREATE TRIGGER trg_notify_on_post_comment
  AFTER INSERT ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_post_comment();

-- ---------------------------------------------------------------------------
-- 7. post_reaction: new reaction on post → notify post author (unless self)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_post_reaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_author_id uuid;
BEGIN
  SELECT p.author_id INTO v_post_author_id
  FROM public.posts p
  WHERE p.id = NEW.post_id;
  IF v_post_author_id IS NULL OR v_post_author_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, post_id, is_read)
  VALUES (v_post_author_id, 'post_reaction', NEW.user_id, NEW.post_id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_post_reaction ON public.post_reactions;
CREATE TRIGGER trg_notify_on_post_reaction
  AFTER INSERT ON public.post_reactions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_post_reaction();

-- ---------------------------------------------------------------------------
-- 8. discussion_reply: new reply in discussion → notify discussion author (unless self)
--    Optional: also notify parent reply author when replying to a reply (could be added later).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_discussion_reply()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_discussion_author_id uuid;
BEGIN
  SELECT d.author_id INTO v_discussion_author_id
  FROM public.discussions d
  WHERE d.id = NEW.discussion_id;
  IF v_discussion_author_id IS NULL OR v_discussion_author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, discussion_id, is_read)
  VALUES (v_discussion_author_id, 'discussion_reply', NEW.author_id, NEW.discussion_id, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_discussion_reply ON public.discussion_replies;
CREATE TRIGGER trg_notify_on_discussion_reply
  AFTER INSERT ON public.discussion_replies
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_discussion_reply();
