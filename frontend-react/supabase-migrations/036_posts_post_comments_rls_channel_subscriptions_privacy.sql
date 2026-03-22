-- 036: RLS on posts and post_comments; channel_subscriptions privacy (only owner/editors see list);
--       channels.subscribers_count + trigger for public count and sort; ban check on subscribe (trigger).

-- 1. Helper: is user banned in channel (active ban: no expires or expires_at > now)
CREATE OR REPLACE FUNCTION public.is_banned_in_channel(p_channel_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.channel_bans
    WHERE channel_id = p_channel_id
      AND user_id = p_user_id
      AND (expires_at IS NULL OR expires_at > now())
  );
$$;
COMMENT ON FUNCTION public.is_banned_in_channel(uuid, uuid) IS 'Returns true if user has an active ban in the channel. Used in RLS and triggers.';

-- 2. Helper: is user channel owner or editor (can publish/manage posts)
CREATE OR REPLACE FUNCTION public.is_channel_owner_or_editor(p_channel_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.channels c WHERE c.id = p_channel_id AND c.owner_id = p_user_id)
  OR EXISTS (SELECT 1 FROM public.channel_editors e WHERE e.channel_id = p_channel_id AND e.user_id = p_user_id)
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_user_id AND p.role IN ('admin', 'super_admin', 'moderator'));
$$;
COMMENT ON FUNCTION public.is_channel_owner_or_editor(uuid, uuid) IS 'Returns true if user can manage channel content. Used in RLS.';

-- 3. channels.subscribers_count: denormalized count so anyone can read it (channels are public) and we can sort by it
ALTER TABLE public.channels
  ADD COLUMN IF NOT EXISTS subscribers_count bigint NOT NULL DEFAULT 0;
COMMENT ON COLUMN public.channels.subscribers_count IS 'Cached subscriber count; updated by trigger. Public read.';

CREATE OR REPLACE FUNCTION public.sync_channel_subscribers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channel_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_channel_id := OLD.channel_id;
  ELSE
    v_channel_id := NEW.channel_id;
  END IF;
  UPDATE public.channels
  SET subscribers_count = (
    SELECT count(*)::bigint FROM public.channel_subscriptions WHERE channel_id = v_channel_id
  )
  WHERE id = v_channel_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_channel_subscribers_count ON public.channel_subscriptions;
CREATE TRIGGER trg_sync_channel_subscribers_count
  AFTER INSERT OR DELETE ON public.channel_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_channel_subscribers_count();

UPDATE public.channels c
SET subscribers_count = (SELECT count(*)::bigint FROM public.channel_subscriptions cs WHERE cs.channel_id = c.id);

-- 4. RLS on posts
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read posts"
  ON public.posts FOR SELECT USING (true);

CREATE POLICY "Channel owner or editor can insert posts"
  ON public.posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND public.is_channel_owner_or_editor(channel_id, auth.uid())
  );

CREATE POLICY "Channel owner or editor can update posts"
  ON public.posts FOR UPDATE
  USING (public.is_channel_owner_or_editor(channel_id, auth.uid()))
  WITH CHECK (public.is_channel_owner_or_editor(channel_id, auth.uid()));

CREATE POLICY "Channel owner or editor can delete posts"
  ON public.posts FOR DELETE
  USING (public.is_channel_owner_or_editor(channel_id, auth.uid()));

-- 5. RLS on post_comments
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read post_comments"
  ON public.post_comments FOR SELECT USING (true);

CREATE POLICY "Authenticated can insert post_comment if not banned"
  ON public.post_comments FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.uid() = author_id
    AND NOT public.is_banned_in_channel(
      (SELECT channel_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );

CREATE POLICY "Author or channel owner/editor can update post_comment"
  ON public.post_comments FOR UPDATE
  USING (
    author_id = auth.uid()
    OR public.is_channel_owner_or_editor(
      (SELECT channel_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  )
  WITH CHECK (
    author_id = auth.uid()
    OR public.is_channel_owner_or_editor(
      (SELECT channel_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );

CREATE POLICY "Author or channel owner/editor can delete post_comment"
  ON public.post_comments FOR DELETE
  USING (
    author_id = auth.uid()
    OR public.is_channel_owner_or_editor(
      (SELECT channel_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );

-- 6. channel_subscriptions: only owner/editors can read (list); keep insert/delete for self
DROP POLICY IF EXISTS "Anyone can read channel_subscriptions" ON public.channel_subscriptions;

CREATE POLICY "Channel owner or editors can read channel_subscriptions"
  ON public.channel_subscriptions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.channels c
      WHERE c.id = channel_subscriptions.channel_id
        AND (c.owner_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.channel_editors e
          WHERE e.channel_id = channel_subscriptions.channel_id AND e.user_id = auth.uid()
        ))
    )
  );

-- 7. Trigger: block subscribe if user is banned
CREATE OR REPLACE FUNCTION public.check_channel_subscription_not_banned()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.is_banned_in_channel(NEW.channel_id, NEW.user_id) THEN
    RAISE EXCEPTION 'You cannot subscribe to this channel'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_channel_subscriptions_check_banned ON public.channel_subscriptions;
CREATE TRIGGER trg_channel_subscriptions_check_banned
  BEFORE INSERT ON public.channel_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.check_channel_subscription_not_banned();
