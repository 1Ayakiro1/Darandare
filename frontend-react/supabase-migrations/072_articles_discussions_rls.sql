-- 072: Row Level Security for core content tables (articles, discussions).
-- Ensures write operations are restricted to authors/admins and provides
-- a defense-in-depth layer on top of realm-aware RPC functions.

-- Enable RLS (idempotent; re-running is safe).
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;

-- =====================================================================
-- Articles RLS
-- =====================================================================

-- Drop existing policies for idempotency
DROP POLICY IF EXISTS "Articles public can read published" ON public.articles;
DROP POLICY IF EXISTS "Articles author can read own" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin can insert" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin can update" ON public.articles;
DROP POLICY IF EXISTS "Articles author or admin can delete" ON public.articles;

-- Public can read published articles (drafts remain private)
CREATE POLICY "Articles public can read published"
  ON public.articles
  FOR SELECT
  USING (published_at IS NOT NULL);

-- Author (or admin) can read own articles (including drafts)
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

-- Insert: author_id must be current user (or admin acting explicitly)
CREATE POLICY "Articles author or admin can insert"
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

-- Update: only author, admin or moderator can update article
CREATE POLICY "Articles author or admin can update"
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

-- Delete: only author, admin or moderator can delete article
CREATE POLICY "Articles author or admin can delete"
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
-- Discussions RLS
-- =====================================================================

-- Drop existing policies for idempotency
DROP POLICY IF EXISTS "Discussions public can read" ON public.discussions;
DROP POLICY IF EXISTS "Discussions author or admin can insert" ON public.discussions;
DROP POLICY IF EXISTS "Discussions author or admin can update" ON public.discussions;
DROP POLICY IF EXISTS "Discussions author or admin can delete" ON public.discussions;

-- Public can read discussions (realm scoping is enforced at RPC level)
CREATE POLICY "Discussions public can read"
  ON public.discussions
  FOR SELECT
  USING (true);

-- Insert: only authenticated users (author_id = auth.uid()) or admins
CREATE POLICY "Discussions author or admin can insert"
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

-- Update: only author, admin or moderator can update discussion
CREATE POLICY "Discussions author or admin can update"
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

-- Delete: only author, admin or moderator can delete discussion
CREATE POLICY "Discussions author or admin can delete"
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

