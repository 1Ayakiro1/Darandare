-- 063: Rename posts->blogs FK constraint so PostgREST hint matches column name (blog_id).
-- After 057 the column is blog_id but the constraint was still posts_channel_id_fkey; this renames it.

ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_channel_id_fkey,
  ADD CONSTRAINT posts_blog_id_fkey
    FOREIGN KEY (blog_id) REFERENCES public.blogs(id) ON DELETE CASCADE;

COMMENT ON CONSTRAINT posts_blog_id_fkey ON public.posts IS 'Post belongs to a blog (Telegram-style channel).';
