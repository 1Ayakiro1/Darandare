-- 059: Blogs per-realm slug uniqueness + optional RLS realm isolation
-- Design: same slug allowed in different realms; read policies can restrict by app.current_realm_id when set.

-- =============================================================================
-- 1. DROP old global UNIQUE(slug) on blogs; ADD UNIQUE(realm_id, slug)
-- =============================================================================
-- Constraint name from original 033 (channels) is channels_slug_key; 057 renamed table to blogs but not the constraint.
ALTER TABLE public.blogs DROP CONSTRAINT IF EXISTS channels_slug_key;
ALTER TABLE public.blogs DROP CONSTRAINT IF EXISTS blogs_slug_key;

ALTER TABLE public.blogs
  ADD CONSTRAINT blogs_realm_id_slug_key UNIQUE (realm_id, slug);

COMMENT ON CONSTRAINT blogs_realm_id_slug_key ON public.blogs IS 'Slug is unique per realm; same slug allowed in different realms.';

-- Index for lookups by (realm_id, slug) is created automatically by UNIQUE constraint.
-- Keep idx_blogs_slug for slug-only lookups (e.g. admin tools); optional, can drop to avoid confusion:
-- DROP INDEX IF EXISTS public.idx_blogs_slug;
-- We keep idx_blogs_slug for now; composite lookups use the unique index.

-- =============================================================================
-- 2. RLS: allow realm-scoped read when app.current_realm_id is set
-- When app.current_realm_id is not set (default), allow all rows (backward compatible).
-- When set (e.g. by future middleware/Edge Function from request), only that realm is visible.
-- =============================================================================

-- blogs: replace "Anyone can read blogs" with conditional policy
DROP POLICY IF EXISTS "Anyone can read blogs" ON public.blogs;

CREATE POLICY "Read blogs (all or by realm when app.current_realm_id set)"
  ON public.blogs FOR SELECT
  USING (
    current_setting('app.current_realm_id', true) IS NULL
    OR current_setting('app.current_realm_id', true) = ''
    OR realm_id::text = current_setting('app.current_realm_id', true)
  );

COMMENT ON POLICY "Read blogs (all or by realm when app.current_realm_id set)" ON public.blogs IS
  'If app.current_realm_id is set (e.g. by middleware), only that realm is visible; otherwise all rows.';

-- posts: same pattern for consistency
DROP POLICY IF EXISTS "Anyone can read posts" ON public.posts;

CREATE POLICY "Read posts (all or by realm when app.current_realm_id set)"
  ON public.posts FOR SELECT
  USING (
    current_setting('app.current_realm_id', true) IS NULL
    OR current_setting('app.current_realm_id', true) = ''
    OR realm_id::text = current_setting('app.current_realm_id', true)
  );

COMMENT ON POLICY "Read posts (all or by realm when app.current_realm_id set)" ON public.posts IS
  'If app.current_realm_id is set, only that realm is visible; otherwise all rows.';

-- blog_subscriptions, blog_hubs, blog_editors, blog_bans: read through blog_id.
-- Restricting blogs SELECT is enough for direct blogs queries.
-- For child tables we keep "Anyone can read" so that joined queries (blog + subscriptions) work
-- when the app selects with realm filter in API. No change to child table policies here.
