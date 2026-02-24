-- 033: Channels (Telegram-style blogs), channel_hubs, channel_subscriptions; posts.channel_id
-- Limits: channel name 100, description 500, post content 10000, title 200, comment content 5000 (enforced in DB + API + UI).

-- 1. channels
CREATE TABLE IF NOT EXISTS public.channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name varchar(100) NOT NULL,
  slug varchar(100) NOT NULL UNIQUE,
  description text,
  avatar_url text,
  banner_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT channels_name_length CHECK (char_length(name) >= 1 AND char_length(name) <= 100),
  CONSTRAINT channels_description_length CHECK (description IS NULL OR char_length(description) <= 500)
);

CREATE INDEX IF NOT EXISTS idx_channels_owner ON public.channels(owner_id);
CREATE INDEX IF NOT EXISTS idx_channels_slug ON public.channels(slug);
COMMENT ON TABLE public.channels IS 'Telegram-style channels (blogs); owner can publish posts';

ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read channels"
  ON public.channels FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create channels"
  ON public.channels FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = owner_id);

CREATE POLICY "Channel owner can update own channel"
  ON public.channels FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Channel owner can delete own channel"
  ON public.channels FOR DELETE
  USING (auth.uid() = owner_id);

-- 2. channel_hubs (max 3 per channel, like article_hubs)
CREATE TABLE IF NOT EXISTS public.channel_hubs (
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  hub_id uuid NOT NULL REFERENCES public.hubs(id) ON DELETE CASCADE,
  PRIMARY KEY (channel_id, hub_id)
);

CREATE INDEX IF NOT EXISTS idx_channel_hubs_hub ON public.channel_hubs(hub_id);
COMMENT ON TABLE public.channel_hubs IS 'Which hubs a channel belongs to; max 3 per channel';

CREATE OR REPLACE FUNCTION public.check_channel_hubs_max_3()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT count(*) INTO v_count FROM public.channel_hubs WHERE channel_id = NEW.channel_id;
    IF v_count >= 3 THEN
      RAISE EXCEPTION 'At most 3 hubs per channel'
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.channel_id IS DISTINCT FROM OLD.channel_id THEN
      SELECT count(*) INTO v_count FROM public.channel_hubs WHERE channel_id = NEW.channel_id;
      IF v_count >= 3 THEN
        RAISE EXCEPTION 'At most 3 hubs per channel'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_channel_hubs_max_3 ON public.channel_hubs;
CREATE TRIGGER trg_channel_hubs_max_3
  BEFORE INSERT OR UPDATE ON public.channel_hubs
  FOR EACH ROW
  EXECUTE FUNCTION public.check_channel_hubs_max_3();

ALTER TABLE public.channel_hubs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read channel_hubs"
  ON public.channel_hubs FOR SELECT USING (true);

CREATE POLICY "Channel owner can manage channel_hubs"
  ON public.channel_hubs FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.channels c WHERE c.id = channel_hubs.channel_id AND c.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.channels c WHERE c.id = channel_hubs.channel_id AND c.owner_id = auth.uid())
  );

-- 3. channel_subscriptions
CREATE TABLE IF NOT EXISTS public.channel_subscriptions (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, channel_id)
);

CREATE INDEX IF NOT EXISTS idx_channel_subscriptions_channel ON public.channel_subscriptions(channel_id);
COMMENT ON TABLE public.channel_subscriptions IS 'User subscriptions to channels';

ALTER TABLE public.channel_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read channel_subscriptions"
  ON public.channel_subscriptions FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own channel subscription"
  ON public.channel_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own channel subscription"
  ON public.channel_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

-- 4. posts: clear related tables then add channel_id
-- Order: post_reactions, post_comment_reactions, post_comments, post_hubs, posts
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'post_comment_reactions') THEN
    DELETE FROM public.post_comment_reactions;
  END IF;
END $$;

DELETE FROM public.post_reactions;
DELETE FROM public.post_comments;
DELETE FROM public.post_hubs;
DELETE FROM public.posts;

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS channel_id uuid REFERENCES public.channels(id) ON DELETE CASCADE;

ALTER TABLE public.posts
  ALTER COLUMN channel_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_posts_channel_id ON public.posts(channel_id);
CREATE INDEX IF NOT EXISTS idx_posts_channel_created ON public.posts(channel_id, created_at DESC);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_content_length CHECK (char_length(content) <= 10000);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_title_length CHECK (title IS NULL OR char_length(title) <= 200);

COMMENT ON COLUMN public.posts.channel_id IS 'Channel this post belongs to (required)';

-- 5. post_comments: limit content length (5000)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'post_comments' AND column_name = 'content'
  ) THEN
    ALTER TABLE public.post_comments
      DROP CONSTRAINT IF EXISTS post_comments_content_length;
    ALTER TABLE public.post_comments
      ADD CONSTRAINT post_comments_content_length CHECK (char_length(content) <= 5000);
  END IF;
EXCEPTION
  WHEN others THEN NULL;
END $$;
