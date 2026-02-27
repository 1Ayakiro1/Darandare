-- 055: search_posts p_all_realms + realm_id; new RPC for_you_feed (articles + posts + discussions)
-- For You v2: unified feed from all realms with recency ordering.

-- search_posts: add p_all_realms and return realm_id (align with search_articles / search_discussions)
DROP FUNCTION IF EXISTS public.search_posts(text, text[], text, integer, integer, uuid, uuid[]);
DROP FUNCTION IF EXISTS public.search_posts(text, text[], text, integer, integer, uuid, uuid[], uuid);

CREATE OR REPLACE FUNCTION public.search_posts(
  p_search text DEFAULT NULL,
  p_tags text[] DEFAULT NULL,
  p_sort text DEFAULT 'newest',
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL,
  p_hub_ids uuid[] DEFAULT NULL,
  p_realm_id uuid DEFAULT NULL,
  p_all_realms boolean DEFAULT false
)
RETURNS TABLE(
  id uuid,
  title text,
  content text,
  author_id uuid,
  tags text[],
  likes_count integer,
  dislikes_count integer,
  comments_count integer,
  views integer,
  published_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  author jsonb,
  user_reaction text,
  total_count bigint,
  hubs jsonb,
  realm_id uuid
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    po.id, po.title, po.content, po.author_id, po.tags,
    po.likes_count, po.dislikes_count, po.comments_count, po.views,
    po.published_at, po.created_at, po.updated_at,
    jsonb_build_object('id', pr.id, 'username', pr.username, 'nickname', pr.nickname, 'tag', pr.tag, 'avatar', pr.avatar, 'avatar_url', pr.avatar_url, 'role', pr.role) AS author,
    CASE WHEN p_user_id IS NOT NULL THEN (SELECT reaction::text FROM post_reactions WHERE post_id = po.id AND user_id = p_user_id LIMIT 1) ELSE NULL END AS user_reaction,
    COUNT(*) OVER() AS total_count,
    COALESCE((SELECT jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug)) FROM post_hubs ph JOIN hubs h ON h.id = ph.hub_id WHERE ph.post_id = po.id), '[]'::jsonb) AS hubs,
    po.realm_id
  FROM posts po
  LEFT JOIN profiles pr ON po.author_id = pr.id
  WHERE (p_all_realms OR po.realm_id = COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1)))
    AND (p_search IS NULL OR po.title ILIKE '%' || p_search || '%' OR po.content ILIKE '%' || p_search || '%')
    AND (p_tags IS NULL OR po.tags && p_tags)
    AND (p_hub_ids IS NULL OR array_length(p_hub_ids, 1) IS NULL OR EXISTS (SELECT 1 FROM post_hubs ph WHERE ph.post_id = po.id AND ph.hub_id = ANY(p_hub_ids)))
  ORDER BY CASE WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM po.created_at) WHEN p_sort = 'popular' THEN (po.likes_count + po.comments_count)::numeric WHEN p_sort = 'trending' THEN (po.likes_count + po.views)::numeric ELSE EXTRACT(EPOCH FROM po.created_at) END DESC
  LIMIT p_take OFFSET p_skip;
END;
$$;

COMMENT ON FUNCTION public.search_posts IS 'Search posts; p_all_realms=true ignores realm; returns realm_id for UI.';

-- for_you_feed: unified feed (articles + posts + discussions) from all realms, newest first
CREATE OR REPLACE FUNCTION public.for_you_feed(
  p_user_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE(
  id uuid,
  content_type text,
  realm_id uuid,
  author_id uuid,
  sort_at timestamptz,
  title text,
  snippet text,
  preview_image_url text,
  likes_count integer,
  comments_count integer,
  views integer,
  author jsonb,
  total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH
  arts AS (
    SELECT
      a.id,
      'article'::text AS content_type,
      a.realm_id,
      a.author_id,
      a.published_at AS sort_at,
      a.title,
      a.excerpt AS snippet,
      a.preview_image AS preview_image_url,
      a.likes_count,
      COALESCE(a.comments_count, 0)::integer AS comments_count,
      a.views,
      jsonb_build_object(
        'id', p.id, 'username', p.username, 'nickname', p.nickname, 'tag', p.tag,
        'avatar', p.avatar, 'avatar_url', p.avatar_url
      ) AS author
    FROM articles a
    LEFT JOIN profiles p ON a.author_id = p.id
    WHERE a.published_at IS NOT NULL
  ),
  pos AS (
    SELECT
      po.id,
      'post'::text AS content_type,
      po.realm_id,
      po.author_id,
      po.created_at AS sort_at,
      po.title,
      left(po.content, 300) AS snippet,
      po.image_url AS preview_image_url,
      po.likes_count,
      po.comments_count,
      po.views,
      jsonb_build_object(
        'id', pr.id, 'username', pr.username, 'nickname', pr.nickname, 'tag', pr.tag,
        'avatar', pr.avatar, 'avatar_url', pr.avatar_url, 'role', pr.role
      ) AS author
    FROM posts po
    LEFT JOIN profiles pr ON po.author_id = pr.id
  ),
  disc AS (
    SELECT
      d.id,
      'discussion'::text AS content_type,
      d.realm_id,
      d.author_id,
      d.created_at AS sort_at,
      d.title,
      left(d.content, 300) AS snippet,
      NULL::text AS preview_image_url,
      COALESCE(d.likes_count, 0)::integer AS likes_count,
      d.replies_count AS comments_count,
      d.views,
      jsonb_build_object(
        'id', pr.id, 'username', pr.username, 'nickname', pr.nickname, 'tag', pr.tag,
        'avatar', pr.avatar, 'avatar_url', pr.avatar_url, 'role', pr.role
      ) AS author
    FROM discussions d
    LEFT JOIN profiles pr ON d.author_id = pr.id
  ),
  unified AS (
    SELECT * FROM arts
    UNION ALL
    SELECT * FROM pos
    UNION ALL
    SELECT * FROM disc
  ),
  counted AS (
    SELECT u.*, COUNT(*) OVER() AS total_count FROM unified u
  )
  SELECT
    c.id,
    c.content_type,
    c.realm_id,
    c.author_id,
    c.sort_at,
    c.title,
    c.snippet,
    c.preview_image_url,
    c.likes_count,
    c.comments_count,
    c.views,
    c.author,
    c.total_count
  FROM counted c
  ORDER BY c.sort_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

COMMENT ON FUNCTION public.for_you_feed IS 'Unified For You feed: articles + posts + discussions from all realms, newest first.';
