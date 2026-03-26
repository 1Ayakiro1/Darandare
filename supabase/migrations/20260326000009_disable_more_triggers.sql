-- In Supabase, if an RLS policy fails or doesn't match, it usually gives a 403 or silently returns empty arrays, not a 400.
-- A 400 Bad Request during an INSERT/DELETE usually means:
-- 1. A missing NOT NULL column
-- 2. A constraint violation (foreign key, unique, check constraint)
-- 3. The JSON body of the request is malformed
-- 4. An invalid UUID format

-- Let's check for any remaining constraints or triggers
DROP TRIGGER IF EXISTS trg_notify_blog_new_post ON public.posts;
DROP FUNCTION IF EXISTS public.notify_blog_subscribers_new_post();
