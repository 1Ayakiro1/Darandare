-- 037: Denormalized comment/reply counts via triggers (articles + discussions).
-- Pattern matches 035 (posts.comments_count). Posts already done; no change.

-- ============================================================
-- 1. Articles: comments_count column + trigger + backfill
-- ============================================================

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS comments_count integer NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.articles.comments_count IS 'Denormalized count of comments; kept in sync by trigger on public.comments';

CREATE OR REPLACE FUNCTION public.sync_articles_comments_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_article_id uuid;
  v_count int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_article_id := OLD.article_id;
  ELSE
    v_article_id := NEW.article_id;
  END IF;

  SELECT count(*)::int INTO v_count
  FROM public.comments
  WHERE article_id = v_article_id;

  UPDATE public.articles
  SET comments_count = v_count
  WHERE id = v_article_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_articles_comments_count ON public.comments;
CREATE TRIGGER trg_sync_articles_comments_count
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_articles_comments_count();

UPDATE public.articles a
SET comments_count = (
  SELECT count(*)::int FROM public.comments c WHERE c.article_id = a.id
);

-- ============================================================
-- 2. Discussions: replies_count column (if missing) + trigger + backfill
-- ============================================================

ALTER TABLE public.discussions
  ADD COLUMN IF NOT EXISTS replies_count integer NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.discussions.replies_count IS 'Denormalized count of discussion_replies; kept in sync by trigger';

CREATE OR REPLACE FUNCTION public.sync_discussions_replies_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_discussion_id uuid;
  v_count int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_discussion_id := OLD.discussion_id;
  ELSE
    v_discussion_id := NEW.discussion_id;
  END IF;

  SELECT count(*)::int INTO v_count
  FROM public.discussion_replies
  WHERE discussion_id = v_discussion_id;

  UPDATE public.discussions
  SET replies_count = v_count
  WHERE id = v_discussion_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_discussions_replies_count ON public.discussion_replies;
CREATE TRIGGER trg_sync_discussions_replies_count
  AFTER INSERT OR DELETE ON public.discussion_replies
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_discussions_replies_count();

UPDATE public.discussions d
SET replies_count = (
  SELECT count(*)::int FROM public.discussion_replies dr WHERE dr.discussion_id = d.id
);

-- ============================================================
-- 3. Extend search_articles to return comments_count
-- ============================================================

DROP FUNCTION IF EXISTS public.search_articles(text, text[], text, text, integer, integer, uuid, uuid[], boolean);

CREATE OR REPLACE FUNCTION public.search_articles(
  p_search text DEFAULT NULL,
  p_tags text[] DEFAULT NULL,
  p_difficulty text DEFAULT NULL,
  p_sort text DEFAULT 'newest',
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL,
  p_hub_ids uuid[] DEFAULT NULL,
  p_include_content boolean DEFAULT false
)
RETURNS TABLE (
  id uuid,
  title text,
  content text,
  excerpt text,
  author_id uuid,
  tags text[],
  difficulty text,
  preview_image text,
  category text,
  publication_type text,
  likes_count integer,
  dislikes_count integer,
  views integer,
  published_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  author jsonb,
  user_reaction text,
  total_count bigint,
  hubs jsonb,
  reaction_counts jsonb,
  comments_count integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id,
    a.title,
    CASE WHEN p_include_content THEN a.content ELSE NULL::text END AS content,
    a.excerpt,
    a.author_id,
    a.tags,
    a.difficulty,
    a.preview_image,
    a.category,
    COALESCE(a.publication_type, 'article') AS publication_type,
    a.likes_count,
    a.dislikes_count,
    a.views,
    a.published_at,
    a.created_at,
    a.updated_at,
    jsonb_build_object(
      'id', p.id,
      'username', p.username,
      'nickname', p.nickname,
      'tag', p.tag,
      'avatar', p.avatar,
      'avatar_url', p.avatar_url
    ) AS author,
    CASE WHEN p_user_id IS NOT NULL THEN
      (SELECT reaction::text FROM article_reactions WHERE article_id = a.id AND user_id = p_user_id LIMIT 1)
    ELSE NULL END AS user_reaction,
    COUNT(*) OVER() AS total_count,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug) ORDER BY h.sort_order)
       FROM article_hubs ah
       JOIN hubs h ON h.id = ah.hub_id
       WHERE ah.article_id = a.id),
      '[]'::jsonb
    ) AS hubs,
    COALESCE(a.reaction_counts, '{}'::jsonb) AS reaction_counts,
    COALESCE(a.comments_count, 0)::integer AS comments_count
  FROM articles a
  LEFT JOIN profiles p ON a.author_id = p.id
  WHERE a.published_at IS NOT NULL
    AND (p_search IS NULL OR a.title ILIKE '%' || p_search || '%' OR a.excerpt ILIKE '%' || p_search || '%')
    AND (p_tags IS NULL OR a.tags && p_tags)
    AND (p_difficulty IS NULL OR a.difficulty = p_difficulty)
    AND (p_hub_ids IS NULL OR array_length(p_hub_ids, 1) IS NULL OR EXISTS (
      SELECT 1 FROM article_hubs ah WHERE ah.article_id = a.id AND ah.hub_id = ANY(p_hub_ids)
    ))
  ORDER BY
    CASE
      WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM a.published_at)
      WHEN p_sort = 'popular' THEN (a.likes_count + a.dislikes_count)::numeric
      WHEN p_sort = 'trending' THEN (a.likes_count + a.views)::numeric
      ELSE EXTRACT(EPOCH FROM a.published_at)
    END DESC
  LIMIT p_take OFFSET p_skip;
END;
$$;

COMMENT ON FUNCTION public.search_articles IS 'Search/filter articles; optional p_hub_ids; p_include_content; returns publication_type and comments_count.';
