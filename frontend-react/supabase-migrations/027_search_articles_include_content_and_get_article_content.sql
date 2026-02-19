-- 027: search_articles optional content + get_article_content helper

-- Drop old signature (without p_include_content) if it exists
DROP FUNCTION IF EXISTS public.search_articles(text, text[], text, text, integer, integer, uuid, uuid[]);

-- Recreate search_articles with an extra boolean flag p_include_content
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
  reaction_counts jsonb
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
    COALESCE(a.reaction_counts, '{}'::jsonb) AS reaction_counts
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

COMMENT ON FUNCTION public.search_articles IS 'Search/filter articles; optional p_hub_ids filters by subscribed hubs; p_include_content controls whether full content is returned.';

-- Lightweight RPC to fetch only content for a single article by UUID
CREATE OR REPLACE FUNCTION public.get_article_content(
  p_article_id uuid
)
RETURNS TABLE (
  id uuid,
  content text,
  read_time_minutes integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.id, a.content, a.read_time_minutes
  FROM articles a
  WHERE a.id = p_article_id;
$$;

