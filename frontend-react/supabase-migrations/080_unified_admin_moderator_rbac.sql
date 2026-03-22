-- Migration 080: Unified RBAC with admin/moderator access
-- Purpose: Consolidate all RLS policy updates to allow admins and moderators
--          to manage content across articles, discussions, posts, and comments.
-- Safety: All DROP POLICY statements use IF EXISTS (idempotent).
--         All CREATE POLICY statements use CREATE POLICY (will error if already exists,
--         but combined with DROP ensures clean state).

-- =====================================================================
-- Ensure RLS is enabled on all tables (idempotent)
-- =====================================================================

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- =====================================================================
-- ARTICLES RLS: Author OR admin/moderator
-- =====================================================================

-- Drop all old article policies (safe: IF EXISTS)
DROP POLICY IF EXISTS "Articles public can read published" ON public.articles;
DROP POLICY IF EXISTS "Articles author can read own" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin can insert" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin can update" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin can delete" ON public.articles;

-- Recreate with admin/moderator support
CREATE POLICY "Articles public can read published"
  ON public.articles
  FOR SELECT
  USING (published_at IS NOT NULL);

CREATE POLICY "Articles author can read own"
  ON public.articles
  FOR SELECT
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Articles author or admin or moderator can insert"
  ON public.articles
  FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

CREATE POLICY "Articles author or admin or moderator can update"
  ON public.articles
  FOR UPDATE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  )
  WITH CHECK (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

CREATE POLICY "Articles author or admin or moderator can delete"
  ON public.articles
  FOR DELETE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

-- =====================================================================
-- DISCUSSIONS RLS: Author OR admin/moderator
-- =====================================================================

DROP POLICY IF EXISTS "Discussions public can read" ON public.discussions;
DROP POLICY IF EXISTS "Discussions author or admin can insert" ON public.discussions;
DROP POLICY IF EXISTS "Discussions author or admin can update" ON public.discussions;
DROP POLICY IF EXISTS "Discussions author or admin can delete" ON public.discussions;

CREATE POLICY "Discussions public can read"
  ON public.discussions
  FOR SELECT
  USING (true);

CREATE POLICY "Discussions author or admin or moderator can insert"
  ON public.discussions
  FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

CREATE POLICY "Discussions author or admin or moderator can update"
  ON public.discussions
  FOR UPDATE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  )
  WITH CHECK (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

CREATE POLICY "Discussions author or admin or moderator can delete"
  ON public.discussions
  FOR DELETE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

-- =====================================================================
-- POSTS RLS: Blog owner OR admin/moderator
-- =====================================================================

-- Helper function: check if user is blog owner
CREATE OR REPLACE FUNCTION public.is_blog_owner(p_blog_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = p_blog_id AND b.owner_id = p_user_id);
$$;
COMMENT ON FUNCTION public.is_blog_owner(uuid, uuid) IS 'Returns true if user is the blog owner. Used in RLS for posts write access.';

-- Helper function: check if user is blog owner or editor OR admin/moderator
CREATE OR REPLACE FUNCTION public.is_blog_owner_or_editor_or_admin(p_blog_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blogs b WHERE b.id = p_blog_id AND b.owner_id = p_user_id
  )
  OR EXISTS (
    SELECT 1 FROM public.blog_editors be WHERE be.blog_id = p_blog_id AND be.user_id = p_user_id
  )
  OR EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = p_user_id AND p.role IN ('admin', 'super_admin', 'moderator')
  );
$$;
COMMENT ON FUNCTION public.is_blog_owner_or_editor_or_admin(uuid, uuid) IS 'Returns true if user is blog owner, editor, or admin/moderator. Used in RLS for posts management.';

DROP POLICY IF EXISTS "Blog owner can insert posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner can update posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner can delete posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or editor can insert posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or editor can update posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or editor can delete posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or admin/moderator can insert posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or admin/moderator can update posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or admin/moderator can delete posts" ON public.posts;
DROP POLICY IF EXISTS "Anyone can read posts" ON public.posts;

CREATE POLICY "Anyone can read posts"
  ON public.posts FOR SELECT USING (true);

CREATE POLICY "Blog owner or admin or moderator can insert posts"
  ON public.posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid())
  );

CREATE POLICY "Blog owner or admin or moderator can update posts"
  ON public.posts FOR UPDATE
  USING (public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid()))
  WITH CHECK (public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid()));

CREATE POLICY "Blog owner or admin or moderator can delete posts"
  ON public.posts FOR DELETE
  USING (public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid()));

-- =====================================================================
-- POST_COMMENTS RLS: Author OR blog owner/editor/admin/moderator
-- =====================================================================

DROP POLICY IF EXISTS "Anyone can read post_comments" ON public.post_comments;
DROP POLICY IF EXISTS "Authenticated can insert post_comment if not banned" ON public.post_comments;
DROP POLICY IF EXISTS "Author or channel owner/editor can update post_comment" ON public.post_comments;
DROP POLICY IF EXISTS "Author or channel owner/editor can delete post_comment" ON public.post_comments;

-- Helper function for checking bans with caching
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
COMMENT ON FUNCTION public.is_banned_in_blog(uuid, uuid) IS 'Returns true if user has an active ban in the blog.';

CREATE POLICY "Anyone can read post_comments"
  ON public.post_comments FOR SELECT USING (true);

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

CREATE POLICY "Author or blog owner or editor or admin or moderator can update post_comment"
  ON public.post_comments FOR UPDATE
  USING (
    author_id = auth.uid()
    OR public.is_blog_owner_or_editor_or_admin(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  )
  WITH CHECK (
    author_id = auth.uid()
    OR public.is_blog_owner_or_editor_or_admin(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );

CREATE POLICY "Author or blog owner or editor or admin or moderator can delete post_comment"
  ON public.post_comments FOR DELETE
  USING (
    author_id = auth.uid()
    OR public.is_blog_owner_or_editor_or_admin(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );

-- =====================================================================
-- COMMENTS (on articles) RLS: Author OR admin/moderator
-- =====================================================================

DROP POLICY IF EXISTS "Anyone can read comments" ON public.comments;
DROP POLICY IF EXISTS "Authenticated can insert comment" ON public.comments;
DROP POLICY IF EXISTS "Author can update own comment" ON public.comments;
DROP POLICY IF EXISTS "Author can delete own comment" ON public.comments;

CREATE POLICY "Anyone can read comments"
  ON public.comments FOR SELECT USING (true);

CREATE POLICY "Authenticated can insert comment"
  ON public.comments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = author_id);

CREATE POLICY "Author or admin or moderator can update comment"
  ON public.comments FOR UPDATE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  )
  WITH CHECK (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

CREATE POLICY "Author or admin or moderator can delete comment"
  ON public.comments FOR DELETE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

-- =====================================================================
-- Grant service_role full access (for backend operations)
-- =====================================================================

GRANT ALL ON public.articles TO service_role;
GRANT ALL ON public.discussions TO service_role;
GRANT ALL ON public.posts TO service_role;
GRANT ALL ON public.post_comments TO service_role;
GRANT ALL ON public.comments TO service_role;

GRANT EXECUTE ON FUNCTION public.is_blog_owner TO service_role;
GRANT EXECUTE ON FUNCTION public.is_blog_owner_or_editor_or_admin TO service_role;
GRANT EXECUTE ON FUNCTION public.is_banned_in_blog TO service_role;

-- =====================================================================
-- Final verification comment
-- =====================================================================

COMMENT ON TABLE public.articles IS 'Articles table with RLS: public can read published, authors/admins/moderators can manage.';
COMMENT ON TABLE public.discussions IS 'Discussions table with RLS: public can read, authors/admins/moderators can manage.';
COMMENT ON TABLE public.posts IS 'Posts table with RLS: public can read, blog owner/editor/admin/moderator can manage.';
COMMENT ON TABLE public.post_comments IS 'Post comments table with RLS: public can read, author or blog managers can update/delete.';
COMMENT ON TABLE public.comments IS 'Comments (article comments) table with RLS: public can read, author/admin/moderator can delete.';
