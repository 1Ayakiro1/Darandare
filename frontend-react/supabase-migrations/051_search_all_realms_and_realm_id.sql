-- 051: search_articles and search_discussions: p_all_realms flag and return realm_id for palette
-- When p_all_realms = true, do not filter by realm. Return realm_id so UI can show realm badge.

-- search_articles (drop 10-arg and 11-arg for idempotency)
DROP FUNCTION IF EXISTS public.search_articles(text, text[], text, text, integer, integer, uuid, uuid[], boolean, uuid, boolean);
DROP FUNCTION IF EXISTS public.search_articles(text, text[], text, text, integer, integer, uuid, uuid[], boolean, uuid);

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
  p_realm_id uuid DEFAULT NULL,
  p_all_realms boolean DEFAULT false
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
  comments_count integer,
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
    COALESCE(a.comments_count, 0)::integer AS comments_count,
    a.realm_id
  FROM articles a
  LEFT JOIN profiles p ON a.author_id = p.id
  WHERE a.published_at IS NOT NULL
    AND (p_all_realms OR a.realm_id = COALESCE(p_realm_id, (SELECT r.id FROM public.realms r WHERE r.slug = 'it' LIMIT 1)))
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

COMMENT ON FUNCTION public.search_articles IS 'Search/filter articles; p_all_realms=true ignores realm; returns realm_id for UI.';

-- search_discussions (drop 9-arg and 10-arg for idempotency)
DROP FUNCTION IF EXISTS public.search_discussions(text, text[], text, text, text, integer, integer, uuid, uuid, boolean);
DROP FUNCTION IF EXISTS public.search_discussions(text, text[], text, text, text, integer, integer, uuid, uuid);

CREATE OR REPLACE FUNCTION public.search_discussions(
  p_search text DEFAULT NULL,
  p_tags text[] DEFAULT NULL,
  p_type text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_sort text DEFAULT 'newest',
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL,
  p_realm_id uuid DEFAULT NULL,
  p_all_realms boolean DEFAULT false
)
RETURNS TABLE(
  id uuid,
  title text,
  content text,
  author_id uuid,
  status text,
  is_pinned boolean,
  category_id uuid,
  replies_count integer,
  views integer,
  created_at timestamptz,
  updated_at timestamptz,
  author jsonb,
  has_accepted_reply boolean,
  total_count bigint,
  likes_count integer,
  dislikes_count integer,
  reaction_counts jsonb,
  user_reaction text,
  realm_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.title,
    d.content,
    d.author_id,
    d.status,
    d.is_pinned,
    d.category_id,
    d.replies_count,
    d.views,
    d.created_at,
    d.updated_at,
    jsonb_build_object(
      'id', pr.id,
      'username', pr.username,
      'nickname', pr.nickname,
      'tag', pr.tag,
      'avatar', pr.avatar,
      'avatar_url', pr.avatar_url,
      'role', pr.role
    ) AS author,
    EXISTS(SELECT 1 FROM discussion_replies dr WHERE dr.discussion_id = d.id AND dr.is_accepted = true) AS has_accepted_reply,
    COUNT(*) OVER() AS total_count,
    COALESCE(d.likes_count, 0)::integer,
    COALESCE(d.dislikes_count, 0)::integer,
    COALESCE(d.reaction_counts, '{}'::jsonb) AS reaction_counts,
    CASE WHEN p_user_id IS NOT NULL THEN
      (SELECT dr2.reaction FROM discussion_reactions dr2 WHERE dr2.discussion_id = d.id AND dr2.user_id = p_user_id LIMIT 1)
    ELSE NULL END AS user_reaction,
    d.realm_id
  FROM discussions d
  LEFT JOIN profiles pr ON d.author_id = pr.id
  WHERE (p_all_realms OR d.realm_id = COALESCE(p_realm_id, (SELECT r.id FROM public.realms r WHERE r.slug = 'it' LIMIT 1)))
    AND (p_search IS NULL OR d.title ILIKE '%' || p_search || '%' OR d.content ILIKE '%' || p_search || '%')
    AND (p_status IS NULL OR d.status = p_status)
    AND (p_type IS NULL OR d.category_id::text = p_type)
  ORDER BY
    d.is_pinned DESC,
    CASE
      WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM d.created_at)
      WHEN p_sort = 'popular' THEN d.replies_count::NUMERIC
      WHEN p_sort = 'active' THEN EXTRACT(EPOCH FROM d.updated_at)
      ELSE EXTRACT(EPOCH FROM d.created_at)
    END DESC
  LIMIT p_take OFFSET p_skip;
END;
$$;

COMMENT ON FUNCTION public.search_discussions IS 'Search discussions; p_all_realms=true ignores realm; returns realm_id for UI.';
