-- Posts: only the blog owner can insert/update/delete posts.
-- Editors (blog_editors) cannot publish; editor publishing may be added later via policy change.
-- post_comments still use is_blog_owner_or_editor for moderation (author or owner/editor can update/delete).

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

-- Replace posts write policies with owner-only checks
DROP POLICY IF EXISTS "Blog owner or editor can insert posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or editor can update posts" ON public.posts;
DROP POLICY IF EXISTS "Blog owner or editor can delete posts" ON public.posts;

CREATE POLICY "Blog owner or admin/moderator can insert posts"
  ON public.posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (
      public.is_blog_owner(blog_id, auth.uid())
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role IN ('admin', 'super_admin', 'moderator')
      )
    )
  );

CREATE POLICY "Blog owner or admin/moderator can update posts"
  ON public.posts FOR UPDATE
  USING (
    public.is_blog_owner(blog_id, auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  )
  WITH CHECK (
    public.is_blog_owner(blog_id, auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );

CREATE POLICY "Blog owner or admin/moderator can delete posts"
  ON public.posts FOR DELETE
  USING (
    public.is_blog_owner(blog_id, auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin', 'moderator')
    )
  );
