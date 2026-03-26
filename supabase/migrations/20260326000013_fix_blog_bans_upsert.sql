-- In Supabase, if you use .upsert(), it requires BOTH INSERT and UPDATE policies
-- Our previous policy only had FOR INSERT
DROP POLICY IF EXISTS "Blog owner or editor can insert ban" ON public.blog_bans;
DROP POLICY IF EXISTS "Blog owner or admin can update ban" ON public.blog_bans;

CREATE POLICY "Blog owner or admin can insert ban"
  ON public.blog_bans FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.blog_users u WHERE u.blog_id = blog_bans.blog_id AND u.user_id = auth.uid() AND u.role IN ('admin', 'editor', 'owner'))
  );

CREATE POLICY "Blog owner or admin can update ban"
  ON public.blog_bans FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.blog_users u WHERE u.blog_id = blog_bans.blog_id AND u.user_id = auth.uid() AND u.role IN ('admin', 'editor', 'owner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = blog_id AND b.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.blog_users u WHERE u.blog_id = blog_bans.blog_id AND u.user_id = auth.uid() AND u.role IN ('admin', 'editor', 'owner'))
  );

-- And just in case, global admins
CREATE POLICY "Global admins can manage bans"
  ON public.blog_bans FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role IN ('admin', 'super_admin'))
  );

NOTIFY pgrst, 'reload schema';
