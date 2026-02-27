-- 043: Add p_realm_id to search_articles, get_article_with_details, get_article_content
-- Default p_realm_id to IT realm for backward compatibility until frontend passes realm.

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
  p_include_content boolean DEFAULT false,
  p_realm_id uuid DEFAULT NULL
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
    AND a.realm_id = COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1))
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

COMMENT ON FUNCTION public.search_articles IS 'Search/filter articles by realm; p_realm_id defaults to IT for backward compat.';

-- get_article_with_details: add p_realm_id, filter by realm (drop old three-arg uuid version)
DROP FUNCTION IF EXISTS public.get_article_with_details(uuid, uuid, boolean);

CREATE OR REPLACE FUNCTION public.get_article_with_details(
  p_article_id uuid,
  p_user_id uuid DEFAULT NULL,
  p_increment_views boolean DEFAULT false,
  p_realm_id uuid DEFAULT NULL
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
  user_reaction text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_realm_id uuid := COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1));
BEGIN
  IF p_increment_views THEN
    UPDATE articles SET views = COALESCE(articles.views, 0) + 1
    WHERE articles.id = p_article_id AND articles.realm_id = v_realm_id;
  END IF;
  RETURN QUERY
  SELECT
    a.id, a.title, a.content, a.excerpt, a.author_id,
    a.tags, a.difficulty, a.preview_image, a.category,
    a.likes_count, a.dislikes_count, a.views,
    a.published_at, a.created_at, a.updated_at,
    jsonb_build_object(
      'id', p.id, 'username', p.username, 'nickname', p.nickname,
      'tag', p.tag, 'avatar', p.avatar, 'avatar_url', p.avatar_url
    ) AS author,
    CASE WHEN p_user_id IS NOT NULL THEN
      (SELECT reaction::TEXT FROM article_reactions WHERE article_id = a.id AND user_id = p_user_id LIMIT 1)
    ELSE NULL END AS user_reaction
  FROM articles a
  LEFT JOIN profiles p ON a.author_id = p.id
  WHERE a.id = p_article_id AND a.realm_id = v_realm_id;
END;
$$;

COMMENT ON FUNCTION public.get_article_with_details(uuid, uuid, boolean, uuid) IS 'Get article by id and realm; p_realm_id defaults to IT.';

-- get_article_content: add p_realm_id (drop old single-arg version)
DROP FUNCTION IF EXISTS public.get_article_content(uuid);

CREATE OR REPLACE FUNCTION public.get_article_content(
  p_article_id uuid,
  p_realm_id uuid DEFAULT NULL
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
  WHERE a.id = p_article_id AND a.realm_id = COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1));
$$;

COMMENT ON FUNCTION public.get_article_content(uuid, uuid) IS 'Get article content by id and realm; p_realm_id defaults to IT.';
