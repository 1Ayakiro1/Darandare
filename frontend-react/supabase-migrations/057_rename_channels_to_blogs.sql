-- 057: Rename channel → blog (tables, columns, functions, triggers, RLS, RPC, notification type)
-- Design: docs/plans/2026-02-26-blogs-channel-to-blog-rename-design.md

-- =============================================================================
-- 1. DROP TRIGGERS (must be first; they reference tables/functions we will rename or drop)
-- =============================================================================
DROP TRIGGER IF EXISTS trg_notify_channel_new_post ON public.posts;
DROP TRIGGER IF EXISTS trg_sync_channel_subscribers_count ON public.channel_subscriptions;
DROP TRIGGER IF EXISTS trg_channel_subscriptions_check_banned ON public.channel_subscriptions;
DROP TRIGGER IF EXISTS trg_channel_hubs_max_3 ON public.channel_hubs;

-- =============================================================================
-- 2. DROP POLICIES that reference channel* tables (USING clauses will break after rename)
-- =============================================================================
-- channel_subscriptions
DROP POLICY IF EXISTS "Channel owner or editors can read channel_subscriptions" ON public.channel_subscriptions;
DROP POLICY IF EXISTS "Anyone can read channel_subscriptions" ON public.channel_subscriptions;
DROP POLICY IF EXISTS "Users can insert own channel subscription" ON public.channel_subscriptions;
DROP POLICY IF EXISTS "Users can delete own channel subscription" ON public.channel_subscriptions;
-- channel_hubs
DROP POLICY IF EXISTS "Channel owner can manage channel_hubs" ON public.channel_hubs;
DROP POLICY IF EXISTS "Anyone can read channel_hubs" ON public.channel_hubs;
-- channel_editors
DROP POLICY IF EXISTS "Anyone can read channel_editors" ON public.channel_editors;
DROP POLICY IF EXISTS "Channel owner can insert editors" ON public.channel_editors;
DROP POLICY IF EXISTS "Channel owner can delete editors" ON public.channel_editors;
-- channel_bans
DROP POLICY IF EXISTS "Anyone can read channel_bans" ON public.channel_bans;
DROP POLICY IF EXISTS "Channel owner or editor can insert ban" ON public.channel_bans;
DROP POLICY IF EXISTS "Channel owner can delete ban" ON public.channel_bans;
-- channels (policies on this table don't reference other tables by name; they'll move with rename)
DROP POLICY IF EXISTS "Anyone can read channels" ON public.channels;
DROP POLICY IF EXISTS "Authenticated users can create channels" ON public.channels;
DROP POLICY IF EXISTS "Channel owner can update own channel" ON public.channels;
DROP POLICY IF EXISTS "Channel owner can delete own channel" ON public.channels;
-- posts (reference channel_id and is_channel_owner_or_editor)
DROP POLICY IF EXISTS "Channel owner or editor can insert posts" ON public.posts;
DROP POLICY IF EXISTS "Channel owner or editor can update posts" ON public.posts;
DROP POLICY IF EXISTS "Channel owner or editor can delete posts" ON public.posts;
-- post_comments (reference channel_id via subquery)
DROP POLICY IF EXISTS "Author or channel owner/editor can update post_comment" ON public.post_comments;
DROP POLICY IF EXISTS "Author or channel owner/editor can delete post_comment" ON public.post_comments;
DROP POLICY IF EXISTS "Authenticated can insert post_comment if not banned" ON public.post_comments;

-- =============================================================================
-- 3. DROP OLD FUNCTIONS
-- =============================================================================
DROP FUNCTION IF EXISTS public.notify_channel_subscribers_new_post() CASCADE;
DROP FUNCTION IF EXISTS public.check_channel_subscription_not_banned() CASCADE;
DROP FUNCTION IF EXISTS public.sync_channel_subscribers_count() CASCADE;
DROP FUNCTION IF EXISTS public.check_channel_hubs_max_3() CASCADE;
DROP FUNCTION IF EXISTS public.is_channel_owner_or_editor(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS public.is_banned_in_channel(uuid, uuid) CASCADE;

-- =============================================================================
-- 4. RENAME TABLES (order: children first to avoid FK issues; actually FK reference parent)
--    Rename leaf tables first, then parent. channels is parent of channel_hubs, channel_subscriptions, etc.
--    So: rename channel_bans, channel_editors (depend on channels), then channel_subscriptions, channel_hubs, then channels.
-- =============================================================================
ALTER TABLE public.channel_bans RENAME TO blog_bans;
ALTER TABLE public.channel_editors RENAME TO blog_editors;
ALTER TABLE public.channel_subscriptions RENAME TO blog_subscriptions;
ALTER TABLE public.channel_hubs RENAME TO blog_hubs;
ALTER TABLE public.channels RENAME TO blogs;

-- =============================================================================
-- 5. RENAME COLUMNS (channel_id → blog_id) and update FK constraint names where needed
-- =============================================================================
ALTER TABLE public.blog_hubs RENAME COLUMN channel_id TO blog_id;
ALTER TABLE public.blog_subscriptions RENAME COLUMN channel_id TO blog_id;
ALTER TABLE public.blog_editors RENAME COLUMN channel_id TO blog_id;
ALTER TABLE public.blog_bans RENAME COLUMN channel_id TO blog_id;
ALTER TABLE public.posts RENAME COLUMN channel_id TO blog_id;

-- =============================================================================
-- 6. RENAME INDEXES (for clarity; optional but helps)
-- =============================================================================
DROP INDEX IF EXISTS public.idx_channels_owner;
CREATE INDEX idx_blogs_owner ON public.blogs(owner_id);
DROP INDEX IF EXISTS public.idx_channels_slug;
CREATE INDEX idx_blogs_slug ON public.blogs(slug);
DROP INDEX IF EXISTS public.idx_channels_realm;
CREATE INDEX idx_blogs_realm ON public.blogs(realm_id);

DROP INDEX IF EXISTS public.idx_channel_hubs_hub;
CREATE INDEX idx_blog_hubs_hub ON public.blog_hubs(hub_id);

DROP INDEX IF EXISTS public.idx_channel_subscriptions_channel;
CREATE INDEX idx_blog_subscriptions_blog ON public.blog_subscriptions(blog_id);

DROP INDEX IF EXISTS public.idx_channel_editors_user;
CREATE INDEX idx_blog_editors_user ON public.blog_editors(user_id);

DROP INDEX IF EXISTS public.idx_channel_bans_user;
CREATE INDEX idx_blog_bans_user ON public.blog_bans(user_id);
DROP INDEX IF EXISTS public.idx_channel_bans_expires;
CREATE INDEX idx_blog_bans_expires ON public.blog_bans(blog_id, expires_at) WHERE expires_at IS NOT NULL;

DROP INDEX IF EXISTS public.idx_posts_channel_id;
CREATE INDEX idx_posts_blog_id ON public.posts(blog_id);
DROP INDEX IF EXISTS public.idx_posts_channel_created;
CREATE INDEX idx_posts_blog_created ON public.posts(blog_id, created_at DESC);

-- =============================================================================
-- 7. RENAME CONSTRAINTS (CHECK names; PK/FK names can stay for now)
-- =============================================================================
ALTER TABLE public.blogs DROP CONSTRAINT IF EXISTS channels_name_length;
ALTER TABLE public.blogs ADD CONSTRAINT blogs_name_length CHECK (char_length(name) >= 1 AND char_length(name) <= 100);
ALTER TABLE public.blogs DROP CONSTRAINT IF EXISTS channels_description_length;
ALTER TABLE public.blogs ADD CONSTRAINT blogs_description_length CHECK (description IS NULL OR char_length(description) <= 500);

COMMENT ON TABLE public.blogs IS 'Blogs (Telegram-style); owner can publish posts';
-- Ensure subscribers_count exists (added in 036; may be missing in some environments)
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS subscribers_count bigint NOT NULL DEFAULT 0;
COMMENT ON COLUMN public.blogs.subscribers_count IS 'Cached subscriber count; updated by trigger. Public read.';
COMMENT ON COLUMN public.posts.blog_id IS 'Blog this post belongs to (required)';

-- =============================================================================
-- 8. NEW HELPER FUNCTIONS
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_banned_in_blog(p_blog_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blog_bans
    WHERE blog_id = p_blog_id
      AND user_id = p_user_id
      AND (expires_at IS NULL OR expires_at > now())
  );
$$;
COMMENT ON FUNCTION public.is_banned_in_blog(uuid, uuid) IS 'Returns true if user has an active ban in the blog. Used in RLS and triggers.';

CREATE OR REPLACE FUNCTION public.is_blog_owner_or_editor(p_blog_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = p_blog_id AND b.owner_id = p_user_id)
  OR EXISTS (SELECT 1 FROM public.blog_editors e WHERE e.blog_id = p_blog_id AND e.user_id = p_user_id);
$$;
COMMENT ON FUNCTION public.is_blog_owner_or_editor(uuid, uuid) IS 'Returns true if user can manage blog content. Used in RLS.';

CREATE OR REPLACE FUNCTION public.check_blog_hubs_max_3()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT count(*) INTO v_count FROM public.blog_hubs WHERE blog_id = NEW.blog_id;
    IF v_count >= 3 THEN
      RAISE EXCEPTION 'At most 3 hubs per blog'
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.blog_id IS DISTINCT FROM OLD.blog_id THEN
      SELECT count(*) INTO v_count FROM public.blog_hubs WHERE blog_id = NEW.blog_id;
      IF v_count >= 3 THEN
        RAISE EXCEPTION 'At most 3 hubs per blog'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_blog_subscribers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_blog_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_blog_id := OLD.blog_id;
  ELSE
    v_blog_id := NEW.blog_id;
  END IF;
  UPDATE public.blogs
  SET subscribers_count = (
    SELECT count(*)::bigint FROM public.blog_subscriptions WHERE blog_id = v_blog_id
  )
  WHERE id = v_blog_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.check_blog_subscription_not_banned()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.is_banned_in_blog(NEW.blog_id, NEW.user_id) THEN
    RAISE EXCEPTION 'You cannot subscribe to this blog'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_blog_subscribers_new_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, actor_id, post_id, is_read)
  SELECT
    bs.user_id,
    'blog_new_post',
    NEW.author_id,
    NEW.id,
    false
  FROM public.blog_subscriptions bs
  WHERE bs.blog_id = NEW.blog_id
    AND bs.user_id != NEW.author_id;
  RETURN NEW;
END;
$$;

-- =============================================================================
-- 9. RLS POLICIES
-- =============================================================================
-- blogs
CREATE POLICY "Anyone can read blogs"
  ON public.blogs FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create blogs"
  ON public.blogs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = owner_id);
CREATE POLICY "Blog owner can update own blog"
  ON public.blogs FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Blog owner can delete own blog"
  ON public.blogs FOR DELETE
  USING (auth.uid() = owner_id);

-- blog_hubs
CREATE POLICY "Anyone can read blog_hubs"
  ON public.blog_hubs FOR SELECT USING (true);
CREATE POLICY "Blog owner can manage blog_hubs"
  ON public.blog_hubs FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_hubs.blog_id AND b.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_hubs.blog_id AND b.owner_id = auth.uid())
  );

-- blog_subscriptions
CREATE POLICY "Blog owner or editors can read blog_subscriptions"
  ON public.blog_subscriptions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.blogs b
      WHERE b.id = blog_subscriptions.blog_id
        AND (b.owner_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.blog_editors e
          WHERE e.blog_id = blog_subscriptions.blog_id AND e.user_id = auth.uid()
        ))
    )
  );
CREATE POLICY "Users can insert own blog subscription"
  ON public.blog_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own blog subscription"
  ON public.blog_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

-- blog_editors
CREATE POLICY "Anyone can read blog_editors"
  ON public.blog_editors FOR SELECT USING (true);
CREATE POLICY "Blog owner can insert editors"
  ON public.blog_editors FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
  );
CREATE POLICY "Blog owner can delete editors"
  ON public.blog_editors FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
  );

-- blog_bans
CREATE POLICY "Anyone can read blog_bans"
  ON public.blog_bans FOR SELECT USING (true);
CREATE POLICY "Blog owner or editor can insert ban"
  ON public.blog_bans FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.blog_editors e WHERE e.blog_id = blog_bans.blog_id AND e.user_id = auth.uid())
  );
CREATE POLICY "Blog owner can delete ban"
  ON public.blog_bans FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
  );

-- posts
CREATE POLICY "Blog owner or editor can insert posts"
  ON public.posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND public.is_blog_owner_or_editor(blog_id, auth.uid())
  );
CREATE POLICY "Blog owner or editor can update posts"
  ON public.posts FOR UPDATE
  USING (public.is_blog_owner_or_editor(blog_id, auth.uid()))
  WITH CHECK (public.is_blog_owner_or_editor(blog_id, auth.uid()));
CREATE POLICY "Blog owner or editor can delete posts"
  ON public.posts FOR DELETE
  USING (public.is_blog_owner_or_editor(blog_id, auth.uid()));

-- post_comments
CREATE POLICY "Authenticated can insert post_comment if not banned"
  ON public.post_comments FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.uid() = author_id
    AND NOT public.is_banned_in_blog(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );
CREATE POLICY "Author or blog owner/editor can update post_comment"
  ON public.post_comments FOR UPDATE
  USING (
    author_id = auth.uid()
    OR public.is_blog_owner_or_editor(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  )
  WITH CHECK (
    author_id = auth.uid()
    OR public.is_blog_owner_or_editor(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );
CREATE POLICY "Author or blog owner/editor can delete post_comment"
  ON public.post_comments FOR DELETE
  USING (
    author_id = auth.uid()
    OR public.is_blog_owner_or_editor(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );

-- =============================================================================
-- 10. TRIGGERS
-- =============================================================================
CREATE TRIGGER trg_blog_hubs_max_3
  BEFORE INSERT OR UPDATE ON public.blog_hubs
  FOR EACH ROW
  EXECUTE FUNCTION public.check_blog_hubs_max_3();

CREATE TRIGGER trg_sync_blog_subscribers_count
  AFTER INSERT OR DELETE ON public.blog_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_blog_subscribers_count();

CREATE TRIGGER trg_blog_subscriptions_check_banned
  BEFORE INSERT ON public.blog_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.check_blog_subscription_not_banned();

CREATE TRIGGER trg_notify_blog_new_post
  AFTER INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_blog_subscribers_new_post();

-- Backfill subscribers_count (trigger will maintain from now on)
UPDATE public.blogs b
SET subscribers_count = (SELECT count(*)::bigint FROM public.blog_subscriptions bs WHERE bs.blog_id = b.id);

-- =============================================================================
-- 11. RPC for_you_feed: use blogs and blog_id in payload
-- =============================================================================
DROP FUNCTION IF EXISTS public.for_you_feed(uuid, integer, integer);

CREATE OR REPLACE FUNCTION public.for_you_feed(
  p_user_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE(
  id uuid,
  content_type text,
  realm_id uuid,
  sort_at timestamptz,
  total_count bigint,
  payload jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH
  arts AS (
    SELECT
      a.id,
      'article'::text AS content_type,
      a.realm_id,
      a.published_at AS sort_at,
      jsonb_build_object(
        'id', a.id,
        'title', a.title,
        'content', NULL::text,
        'excerpt', a.excerpt,
        'author_id', a.author_id,
        'tags', COALESCE(a.tags, '{}'),
        'difficulty', a.difficulty,
        'preview_image', a.preview_image,
        'category', a.category,
        'publication_type', COALESCE(a.publication_type, 'article'),
        'likes_count', a.likes_count,
        'dislikes_count', a.dislikes_count,
        'views', a.views,
        'published_at', a.published_at,
        'created_at', a.created_at,
        'updated_at', a.updated_at,
        'author', jsonb_build_object(
          'id', p.id, 'username', p.username, 'nickname', p.nickname, 'tag', p.tag,
          'avatar', p.avatar, 'avatar_url', p.avatar_url
        ),
        'user_reaction', CASE WHEN p_user_id IS NOT NULL THEN
          (SELECT reaction::text FROM article_reactions ar WHERE ar.article_id = a.id AND ar.user_id = p_user_id LIMIT 1)
        ELSE NULL END,
        'total_count', 0::bigint,
        'hubs', COALESCE(
          (SELECT jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug) ORDER BY h.sort_order)
           FROM article_hubs ah JOIN hubs h ON h.id = ah.hub_id WHERE ah.article_id = a.id),
          '[]'::jsonb
        ),
        'reaction_counts', COALESCE(a.reaction_counts, '{}'::jsonb),
        'comments_count', COALESCE(a.comments_count, 0)::integer,
        'realm_id', a.realm_id
      ) AS payload
    FROM articles a
    LEFT JOIN profiles p ON a.author_id = p.id
    WHERE a.published_at IS NOT NULL
  ),
  pos AS (
    SELECT
      po.id,
      'post'::text AS content_type,
      po.realm_id,
      po.created_at AS sort_at,
      jsonb_build_object(
        'id', po.id,
        'title', po.title,
        'content', po.content,
        'author_id', po.author_id,
        'tags', COALESCE(po.tags, '{}'),
        'likes_count', po.likes_count,
        'dislikes_count', po.dislikes_count,
        'comments_count', po.comments_count,
        'views', po.views,
        'published_at', po.published_at,
        'created_at', po.created_at,
        'updated_at', po.updated_at,
        'author', jsonb_build_object(
          'id', pr.id, 'username', pr.username, 'nickname', pr.nickname, 'tag', pr.tag,
          'avatar', pr.avatar, 'avatar_url', pr.avatar_url, 'role', pr.role
        ),
        'user_reaction', CASE WHEN p_user_id IS NOT NULL THEN
          (SELECT reaction::text FROM post_reactions prr WHERE prr.post_id = po.id AND prr.user_id = p_user_id LIMIT 1)
        ELSE NULL END,
        'total_count', 0::bigint,
        'hubs', COALESCE(
          (SELECT jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug))
           FROM post_hubs ph JOIN hubs h ON h.id = ph.hub_id WHERE ph.post_id = po.id),
          '[]'::jsonb
        ),
        'realm_id', po.realm_id,
        'blog', CASE WHEN bl.id IS NOT NULL THEN
          jsonb_build_object('id', bl.id, 'name', bl.name, 'slug', bl.slug, 'avatar_url', bl.avatar_url)
        ELSE NULL END,
        'blog_id', po.blog_id
      ) AS payload
    FROM posts po
    LEFT JOIN profiles pr ON po.author_id = pr.id
    LEFT JOIN blogs bl ON bl.id = po.blog_id
  ),
  disc AS (
    SELECT
      d.id,
      'discussion'::text AS content_type,
      d.realm_id,
      d.created_at AS sort_at,
      jsonb_build_object(
        'id', d.id,
        'title', d.title,
        'content', d.content,
        'author_id', d.author_id,
        'status', d.status,
        'is_pinned', d.is_pinned,
        'category_id', d.category_id,
        'replies_count', d.replies_count,
        'views', d.views,
        'created_at', d.created_at,
        'updated_at', d.updated_at,
        'author', jsonb_build_object(
          'id', pr.id, 'username', pr.username, 'nickname', pr.nickname, 'tag', pr.tag,
          'avatar', pr.avatar, 'avatar_url', pr.avatar_url, 'role', pr.role
        ),
        'has_accepted_reply', EXISTS(SELECT 1 FROM discussion_replies dr WHERE dr.discussion_id = d.id AND dr.is_accepted = true),
        'total_count', 0::bigint,
        'likes_count', COALESCE(d.likes_count, 0)::integer,
        'dislikes_count', COALESCE(d.dislikes_count, 0)::integer,
        'reaction_counts', COALESCE(d.reaction_counts, '{}'::jsonb),
        'user_reaction', CASE WHEN p_user_id IS NOT NULL THEN
          (SELECT dr2.reaction FROM discussion_reactions dr2 WHERE dr2.discussion_id = d.id AND dr2.user_id = p_user_id LIMIT 1)
        ELSE NULL END,
        'realm_id', d.realm_id,
        'tags', '[]'::jsonb,
        'type', 'discussion',
        'accepted_reply_id', (SELECT dr4.id FROM discussion_replies dr4 WHERE dr4.discussion_id = d.id AND dr4.is_accepted = true LIMIT 1),
        'last_reply_at', (SELECT max(dr3.created_at) FROM discussion_replies dr3 WHERE dr3.discussion_id = d.id),
        'published_at', d.created_at
      ) AS payload
    FROM discussions d
    LEFT JOIN profiles pr ON d.author_id = pr.id
  ),
  unified AS (
    SELECT arts.id AS feed_id, arts.content_type, arts.realm_id, arts.sort_at, arts.payload FROM arts
    UNION ALL
    SELECT pos.id AS feed_id, pos.content_type, pos.realm_id, pos.sort_at, pos.payload FROM pos
    UNION ALL
    SELECT disc.id AS feed_id, disc.content_type, disc.realm_id, disc.sort_at, disc.payload FROM disc
  ),
  counted AS (
    SELECT u.feed_id, u.content_type, u.realm_id, u.sort_at, u.payload, COUNT(*) OVER() AS total_count
    FROM unified u
  )
  SELECT
    c.feed_id AS id,
    c.content_type,
    c.realm_id,
    c.sort_at,
    c.total_count,
    jsonb_set(c.payload, '{total_count}', to_jsonb(c.total_count::bigint)) AS payload
  FROM counted c
  ORDER BY c.sort_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

COMMENT ON FUNCTION public.for_you_feed IS 'Unified For You feed with full payloads per type; post payload includes blog/blog_id.';

-- =============================================================================
-- 12. NOTIFICATIONS: update existing rows to blog_new_post
-- =============================================================================
UPDATE public.notifications SET type = 'blog_new_post' WHERE type = 'channel_new_post';
