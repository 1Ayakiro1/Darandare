-- Fix infinite recursion in blog_users policy

-- Drop the recursive policy
DROP POLICY IF EXISTS "Blog owners and admins can manage blog users" ON public.blog_users;

-- Recreate as separate policies for INSERT, UPDATE, DELETE to avoid triggering on SELECT
CREATE POLICY "Blog owners and admins can insert blog users" ON public.blog_users
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.blogs 
      WHERE blogs.id = blog_users.blog_id 
      AND blogs.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.blog_users bu
      WHERE bu.blog_id = blog_users.blog_id
      AND bu.user_id = auth.uid()
      AND bu.role IN ('admin', 'owner')
    )
  );

CREATE POLICY "Blog owners and admins can update blog users" ON public.blog_users
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.blogs 
      WHERE blogs.id = blog_users.blog_id 
      AND blogs.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.blog_users bu
      WHERE bu.blog_id = blog_users.blog_id
      AND bu.user_id = auth.uid()
      AND bu.role IN ('admin', 'owner')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.blogs 
      WHERE blogs.id = blog_users.blog_id 
      AND blogs.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.blog_users bu
      WHERE bu.blog_id = blog_users.blog_id
      AND bu.user_id = auth.uid()
      AND bu.role IN ('admin', 'owner')
    )
  );

CREATE POLICY "Blog owners and admins can delete blog users" ON public.blog_users
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.blogs 
      WHERE blogs.id = blog_users.blog_id 
      AND blogs.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.blog_users bu
      WHERE bu.blog_id = blog_users.blog_id
      AND bu.user_id = auth.uid()
      AND bu.role IN ('admin', 'owner')
    )
  );

-- Reload PostgREST schema cache to clear any stale 500 errors
NOTIFY pgrst, 'reload schema';
