-- Fix articles RLS: include ALL mod roles (owner, main_admin, admin, super_admin, moderator)
-- Previously only 'admin' and 'super_admin' were included in SELECT policy,
-- missing 'owner', 'main_admin', 'moderator' — causing 404 for owners/main_admins viewing pending_review articles.
-- Also add moderation_status != 'deleted' filter to public read policy.

-- Drop ALL existing article policies
DROP POLICY IF EXISTS "Articles can be read by admins" ON public.articles;
DROP POLICY IF EXISTS "Articles can be read by anyone if published" ON public.articles;
DROP POLICY IF EXISTS "Articles can be read by author" ON public.articles;
DROP POLICY IF EXISTS "Articles author can read own" ON public.articles;
DROP POLICY IF EXISTS "Articles public can read published" ON public.articles;
DROP POLICY IF EXISTS "Admins can delete any article" ON public.articles;
DROP POLICY IF EXISTS "Admins can update any article" ON public.articles;
DROP POLICY IF EXISTS "Authors can delete their own articles" ON public.articles;
DROP POLICY IF EXISTS "Authors can insert their own articles" ON public.articles;
DROP POLICY IF EXISTS "Authors can update their own articles" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin or moderator can insert" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin or moderator can update" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin or moderator can delete" ON public.articles;

-- Recreate with ALL mod roles

-- SELECT: public can read published & non-deleted articles
CREATE POLICY "Articles public can read published"
  ON public.articles
  FOR SELECT
  USING (published_at IS NOT NULL AND moderation_status != 'deleted');

-- SELECT: author can read own drafts; admins/mods can read any (including pending_review)
CREATE POLICY "Articles author can read own"
  ON public.articles
  FOR SELECT
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('owner', 'main_admin', 'admin', 'super_admin', 'moderator')
    )
  );

-- INSERT: only authors can insert their own articles
CREATE POLICY "Articles author can insert own"
  ON public.articles
  FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
  );

-- UPDATE: author or admin/mod
CREATE POLICY "Articles author or mod can update"
  ON public.articles
  FOR UPDATE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('owner', 'main_admin', 'admin', 'super_admin', 'moderator')
    )
  )
  WITH CHECK (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('owner', 'main_admin', 'admin', 'super_admin', 'moderator')
    )
  );

-- DELETE: author or admin/mod
CREATE POLICY "Articles author or mod can delete"
  ON public.articles
  FOR DELETE
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('owner', 'main_admin', 'admin', 'super_admin', 'moderator')
    )
  );
