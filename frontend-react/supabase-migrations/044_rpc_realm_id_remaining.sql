-- 044: Add p_realm_id to remaining RPCs (hubs, posts, discussions)
-- Default p_realm_id to IT for backward compatibility.

-- search_posts
DROP FUNCTION IF EXISTS public.search_posts(text, text[], text, integer, integer, uuid, uuid[]);

CREATE OR REPLACE FUNCTION public.search_posts(
  p_search text DEFAULT NULL,
  p_tags text[] DEFAULT NULL,
  p_sort text DEFAULT 'newest',
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL,
  p_hub_ids uuid[] DEFAULT NULL,
  p_realm_id uuid DEFAULT NULL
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
  hubs jsonb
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
    COALESCE((SELECT jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug)) FROM post_hubs ph JOIN hubs h ON h.id = ph.hub_id WHERE ph.post_id = po.id), '[]'::jsonb) AS hubs
  FROM posts po
  LEFT JOIN profiles pr ON po.author_id = pr.id
  WHERE po.realm_id = COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1))
    AND (p_search IS NULL OR po.title ILIKE '%' || p_search || '%' OR po.content ILIKE '%' || p_search || '%')
    AND (p_tags IS NULL OR po.tags && p_tags)
    AND (p_hub_ids IS NULL OR array_length(p_hub_ids, 1) IS NULL OR EXISTS (SELECT 1 FROM post_hubs ph WHERE ph.post_id = po.id AND ph.hub_id = ANY(p_hub_ids)))
  ORDER BY CASE WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM po.created_at) WHEN p_sort = 'popular' THEN (po.likes_count + po.comments_count)::numeric WHEN p_sort = 'trending' THEN (po.likes_count + po.views)::numeric ELSE EXTRACT(EPOCH FROM po.created_at) END DESC
  LIMIT p_take OFFSET p_skip;
END;
$$;

COMMENT ON FUNCTION public.search_posts IS 'Search posts by realm; p_realm_id defaults to IT.';

-- search_discussions
DROP FUNCTION IF EXISTS public.search_discussions(text, text[], text, text, text, integer, integer, uuid);

CREATE OR REPLACE FUNCTION public.search_discussions(
  p_search text DEFAULT NULL,
  p_tags text[] DEFAULT NULL,
  p_type text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_sort text DEFAULT 'newest',
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL,
  p_realm_id uuid DEFAULT NULL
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
  user_reaction text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id, d.title, d.content, d.author_id,
    d.status, d.is_pinned, d.category_id,
    d.replies_count, d.views,
    d.created_at, d.updated_at,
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
    ELSE NULL END AS user_reaction
  FROM discussions d
  LEFT JOIN profiles pr ON d.author_id = pr.id
  WHERE d.realm_id = COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1))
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

COMMENT ON FUNCTION public.search_discussions IS 'Search discussions by realm; p_realm_id defaults to IT.';

-- get_hub_details: add p_realm_id so hub is returned only if in that realm (drop old two-arg version)
DROP FUNCTION IF EXISTS public.get_hub_details(text, uuid);

CREATE OR REPLACE FUNCTION public.get_hub_details(
  p_slug text DEFAULT NULL,
  p_id uuid DEFAULT NULL,
  p_realm_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  description text,
  image_url text,
  banner_url text,
  subscribers_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (p_slug IS NULL) = (p_id IS NULL) THEN
    RAISE EXCEPTION 'Exactly one of p_slug or p_id must be provided';
  END IF;
  RETURN QUERY
  SELECT
    h.id, h.name, h.slug, h.description, h.image_url, h.banner_url,
    (SELECT COUNT(*)::bigint FROM public.user_hub_subscriptions u WHERE u.hub_id = h.id) AS subscribers_count
  FROM public.hubs h
  WHERE h.realm_id = COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1))
    AND ((p_slug IS NOT NULL AND h.slug = p_slug) OR (p_id IS NOT NULL AND h.id = p_id))
  LIMIT 1;
END;
$$;

COMMENT ON FUNCTION public.get_hub_details(text, uuid, uuid) IS 'Get hub by slug or id within realm; p_realm_id defaults to IT.';

-- get_hub_subscriber_counts: add p_realm_id to return only hubs in that realm (drop no-arg version)
DROP FUNCTION IF EXISTS public.get_hub_subscriber_counts();

CREATE OR REPLACE FUNCTION public.get_hub_subscriber_counts(
  p_realm_id uuid DEFAULT NULL
)
RETURNS TABLE (hub_id uuid, subscribers_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.hub_id, COUNT(*)::bigint
  FROM public.user_hub_subscriptions u
  JOIN public.hubs h ON h.id = u.hub_id AND h.realm_id = COALESCE(p_realm_id, (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1))
  GROUP BY u.hub_id;
$$;

COMMENT ON FUNCTION public.get_hub_subscriber_counts(uuid) IS 'Per-hub subscriber counts for hubs in the given realm; p_realm_id defaults to IT.';
