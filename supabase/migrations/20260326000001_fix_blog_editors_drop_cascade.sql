-- Fixes for dropped functions and policies caused by DROP TABLE blog_editors CASCADE

-- 1. Recreate missing functions using blog_users
CREATE OR REPLACE FUNCTION public.is_blog_owner_or_editor(p_blog_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = p_blog_id AND b.owner_id = p_user_id)
  OR EXISTS (SELECT 1 FROM public.blog_users u WHERE u.blog_id = p_blog_id AND u.user_id = p_user_id AND u.role IN ('admin', 'editor', 'owner'));
$$;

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
    SELECT 1 FROM public.blog_users u WHERE u.blog_id = p_blog_id AND u.user_id = p_user_id AND u.role IN ('admin', 'editor', 'owner')
  )
  OR EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = p_user_id AND p.role IN ('admin', 'super_admin', 'moderator')
  );
$$;

-- 2. Recreate policies on blog_subscriptions
DROP POLICY IF EXISTS "Blog owner or editors can read blog_subscriptions" ON public.blog_subscriptions;
CREATE POLICY "Blog owner or editors can read blog_subscriptions"
  ON public.blog_subscriptions FOR SELECT
  USING (
    public.is_blog_owner_or_editor(blog_id, auth.uid())
  );

-- 3. Recreate policies on posts that were dropped
DROP POLICY IF EXISTS "Blog owner or admin or moderator can insert posts" ON public.posts;
CREATE POLICY "Blog owner or admin or moderator can insert posts"
  ON public.posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid())
  );

DROP POLICY IF EXISTS "Blog owner or admin or moderator can update posts" ON public.posts;
CREATE POLICY "Blog owner or admin or moderator can update posts"
  ON public.posts FOR UPDATE
  USING (public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid()))
  WITH CHECK (public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid()));

DROP POLICY IF EXISTS "Blog owner or admin or moderator can delete posts" ON public.posts;
CREATE POLICY "Blog owner or admin or moderator can delete posts"
  ON public.posts FOR DELETE
  USING (public.is_blog_owner_or_editor_or_admin(blog_id, auth.uid()));

-- 4. Recreate policies on post_comments
DROP POLICY IF EXISTS "Author or blog owner/editor can update post_comment" ON public.post_comments;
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

DROP POLICY IF EXISTS "Author or blog owner/editor can delete post_comment" ON public.post_comments;
CREATE POLICY "Author or blog owner/editor can delete post_comment"
  ON public.post_comments FOR DELETE
  USING (
    author_id = auth.uid()
    OR public.is_blog_owner_or_editor(
      (SELECT blog_id FROM public.posts WHERE id = post_comments.post_id),
      auth.uid()
    )
  );

-- 5. Recreate policies on blog_bans
DROP POLICY IF EXISTS "Blog owner or editor can insert ban" ON public.blog_bans;
CREATE POLICY "Blog owner or editor can insert ban"
  ON public.blog_bans FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.blog_users u WHERE u.blog_id = blog_bans.blog_id AND u.user_id = auth.uid() AND u.role IN ('admin', 'editor', 'owner'))
  );
