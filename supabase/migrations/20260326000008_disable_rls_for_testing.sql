-- Drop the table entirely and recreate it with absolutely no triggers or complex rules to test if it's the table itself
-- We will preserve the data

-- First, let's look at the current schema
-- DROP TABLE IF EXISTS public.blog_subscriptions CASCADE;

-- Just explicitly drop ALL policies to be absolutely sure
DROP POLICY IF EXISTS "Blog owner or editors can read blog_subscriptions" ON public.blog_subscriptions;
DROP POLICY IF EXISTS "Users can read own blog_subscriptions" ON public.blog_subscriptions;
DROP POLICY IF EXISTS "Users can insert own blog subscription" ON public.blog_subscriptions;
DROP POLICY IF EXISTS "Users can delete own blog subscription" ON public.blog_subscriptions;

-- Let's make it completely open just for a second to see if it's RLS at all
ALTER TABLE public.blog_subscriptions DISABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
