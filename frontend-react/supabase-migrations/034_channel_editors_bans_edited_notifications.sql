-- 034: Phase 3 — Channel editors, channel bans, post/comment "edited", notifications on new post
-- Editors: channel_editors table; owner + editors can publish/manage. Ban: channel_bans; owner can ban.
-- edited_at on posts and post_comments. notifications.post_id + trigger for channel_new_post.

-- 1. channel_editors (owner adds editors; editors can publish/edit/delete posts in channel)
CREATE TABLE IF NOT EXISTS public.channel_editors (
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  added_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_channel_editors_user ON public.channel_editors(user_id);
COMMENT ON TABLE public.channel_editors IS 'Editors can publish and manage posts in the channel; owner manages list';

ALTER TABLE public.channel_editors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read channel_editors"
  ON public.channel_editors FOR SELECT USING (true);

CREATE POLICY "Channel owner can insert editors"
  ON public.channel_editors FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
  );

CREATE POLICY "Channel owner can delete editors"
  ON public.channel_editors FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
  );

-- 2. channel_bans (owner can ban user from channel: no subscribe, no comment)
CREATE TABLE IF NOT EXISTS public.channel_bans (
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  banned_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_channel_bans_user ON public.channel_bans(user_id);
CREATE INDEX IF NOT EXISTS idx_channel_bans_expires ON public.channel_bans(channel_id, expires_at) WHERE expires_at IS NOT NULL;
COMMENT ON TABLE public.channel_bans IS 'Banned users cannot subscribe or comment in this channel';

ALTER TABLE public.channel_bans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read channel_bans"
  ON public.channel_bans FOR SELECT USING (true);

CREATE POLICY "Channel owner or editor can insert ban"
  ON public.channel_bans FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.channel_editors e WHERE e.channel_id = channel_bans.channel_id AND e.user_id = auth.uid())
  );

CREATE POLICY "Channel owner can delete ban"
  ON public.channel_bans FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
  );

-- 3. posts: add edited_at (set by trigger on UPDATE when content/title/image_url/tags change)
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS edited_at timestamptz;

COMMENT ON COLUMN public.posts.edited_at IS 'Set when post content/title/image/tags are updated';

-- Trigger: set edited_at on post update when relevant columns change
CREATE OR REPLACE FUNCTION public.set_post_edited_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (
    OLD.content IS DISTINCT FROM NEW.content
    OR OLD.title IS DISTINCT FROM NEW.title
    OR OLD.image_url IS DISTINCT FROM NEW.image_url
    OR OLD.tags IS DISTINCT FROM NEW.tags
  ) THEN
    NEW.edited_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_posts_set_edited_at ON public.posts;
CREATE TRIGGER trg_posts_set_edited_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_post_edited_at();

-- 4. post_comments: add edited_at
ALTER TABLE public.post_comments
  ADD COLUMN IF NOT EXISTS edited_at timestamptz;

COMMENT ON COLUMN public.post_comments.edited_at IS 'Set when comment content is updated';

CREATE OR REPLACE FUNCTION public.set_post_comment_edited_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.content IS DISTINCT FROM NEW.content THEN
    NEW.edited_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_post_comments_set_edited_at ON public.post_comments;
CREATE TRIGGER trg_post_comments_set_edited_at
  BEFORE UPDATE ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_post_comment_edited_at();

-- 5. notifications: add post_id for channel_new_post (and post_comment/post_reaction if needed)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'post_id'
  ) THEN
    ALTER TABLE public.notifications ADD COLUMN post_id uuid REFERENCES public.posts(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_notifications_post_id ON public.notifications(post_id) WHERE post_id IS NOT NULL;

-- 6. Trigger: on new post, notify channel subscribers (except author)
CREATE OR REPLACE FUNCTION public.notify_channel_subscribers_new_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sub record;
BEGIN
  INSERT INTO public.notifications (user_id, type, actor_id, post_id, is_read)
  SELECT
    cs.user_id,
    'channel_new_post',
    NEW.author_id,
    NEW.id,
    false
  FROM public.channel_subscriptions cs
  WHERE cs.channel_id = NEW.channel_id
    AND cs.user_id != NEW.author_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_channel_new_post ON public.posts;
CREATE TRIGGER trg_notify_channel_new_post
  AFTER INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_channel_subscribers_new_post();

-- RLS on notifications: INSERT is not allowed for normal users; only trigger (SECURITY DEFINER) and admin/service insert.
-- Existing policies: SELECT/UPDATE/DELETE by user_id. No policy for INSERT from anon/authenticated → only trigger can insert.
