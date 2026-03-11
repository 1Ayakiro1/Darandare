-- 079: Use realm-aware display profile in search_* and for_you_feed
-- Wire public.get_display_profile() into search_articles, search_posts, search_discussions and for_you_feed
-- so that author payloads become realm-aware (realm_profiles override, profiles as fallback).

-- search_articles: realm-aware author
CREATE OR REPLACE FUNCTION public.search_articles(
  p_search text DEFAULT NULL::text,
  p_tags text[] DEFAULT NULL::text[],
  p_difficulty text DEFAULT NULL::text,
  p_sort text DEFAULT 'newest'::text,
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL::uuid,
  p_hub_ids uuid[] DEFAULT NULL::uuid[],
  p_include_content boolean DEFAULT false,
  p_realm_id uuid DEFAULT NULL::uuid,
  p_all_realms boolean DEFAULT false
)
RETURNS TABLE(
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
  published_at timestamp with time zone,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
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
SET search_path = 'public'
AS $function$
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
      'id', dp.user_id,
      'username', dp.display_name,
      'nickname', dp.display_name,
      'display_name', dp.display_name,
      'tag', dp.tag,
      'avatar', dp.avatar_url,
      'avatar_url', dp.avatar_url
    ) AS author,
    CASE
      WHEN p_user_id IS NOT NULL THEN (
        SELECT reaction::text
        FROM article_reactions
        WHERE article_id = a.id
          AND user_id = p_user_id
        LIMIT 1
      )
      ELSE NULL
    END AS user_reaction,
    COUNT(*) OVER() AS total_count,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug)
          ORDER BY h.sort_order
        )
        FROM article_hubs ah
        JOIN hubs h ON h.id = ah.hub_id
        WHERE ah.article_id = a.id
      ),
      '[]'::jsonb
    ) AS hubs,
    COALESCE(a.reaction_counts, '{}'::jsonb) AS reaction_counts,
    COALESCE(a.comments_count, 0)::integer AS comments_count,
    a.realm_id
  FROM articles a
  LEFT JOIN LATERAL public.get_display_profile(
    a.author_id,
    COALESCE(p_realm_id, a.realm_id)
  ) AS dp ON TRUE
  WHERE a.published_at IS NOT NULL
    AND (
      p_all_realms
      OR a.realm_id = COALESCE(
        p_realm_id,
        (SELECT r.id FROM public.realms r WHERE r.slug = 'it' LIMIT 1)
      )
    )
    AND (
      p_search IS NULL
      OR a.title ILIKE '%' || p_search || '%'
      OR a.excerpt ILIKE '%' || p_search || '%'
    )
    AND (p_tags IS NULL OR a.tags && p_tags)
    AND (p_difficulty IS NULL OR a.difficulty = p_difficulty)
    AND (
      p_hub_ids IS NULL
      OR array_length(p_hub_ids, 1) IS NULL
      OR EXISTS (
        SELECT 1
        FROM article_hubs ah
        WHERE ah.article_id = a.id
          AND ah.hub_id = ANY (p_hub_ids)
      )
    )
  ORDER BY
    CASE
      WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM a.published_at)
      WHEN p_sort = 'popular' THEN (a.likes_count + a.dislikes_count)::numeric
      WHEN p_sort = 'trending' THEN (a.likes_count + a.views)::numeric
      ELSE EXTRACT(EPOCH FROM a.published_at)
    END DESC
  LIMIT p_take OFFSET p_skip;
END;
$function$;

COMMENT ON FUNCTION public.search_articles(text, text[], text, text, integer, integer, uuid, uuid[], boolean, uuid, boolean)
  IS 'Search/filter articles; p_all_realms=true ignores realm; returns realm_id and realm-aware author profile for UI.';

-- search_posts: realm-aware author
CREATE OR REPLACE FUNCTION public.search_posts(
  p_search text DEFAULT NULL::text,
  p_tags text[] DEFAULT NULL::text[],
  p_sort text DEFAULT 'newest'::text,
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL::uuid,
  p_hub_ids uuid[] DEFAULT NULL::uuid[],
  p_realm_id uuid DEFAULT NULL::uuid,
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
  published_at timestamp with time zone,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  author jsonb,
  user_reaction text,
  total_count bigint,
  hubs jsonb,
  realm_id uuid
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT
    po.id,
    po.title,
    po.content,
    po.author_id,
    po.tags,
    po.likes_count,
    po.dislikes_count,
    po.comments_count,
    po.views,
    po.published_at,
    po.created_at,
    po.updated_at,
    jsonb_build_object(
      'id', dp.user_id,
      'username', dp.display_name,
      'nickname', dp.display_name,
      'display_name', dp.display_name,
      'tag', dp.tag,
      'avatar', dp.avatar_url,
      'avatar_url', dp.avatar_url,
      'role', pr.role
    ) AS author,
    CASE
      WHEN p_user_id IS NOT NULL THEN (
        SELECT reaction::text
        FROM post_reactions
        WHERE post_id = po.id
          AND user_id = p_user_id
        LIMIT 1
      )
      ELSE NULL
    END AS user_reaction,
    COUNT(*) OVER() AS total_count,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug)
        )
        FROM post_hubs ph
        JOIN hubs h ON h.id = ph.hub_id
        WHERE ph.post_id = po.id
      ),
      '[]'::jsonb
    ) AS hubs,
    po.realm_id
  FROM posts po
  LEFT JOIN LATERAL public.get_display_profile(
    po.author_id,
    COALESCE(p_realm_id, po.realm_id)
  ) AS dp ON TRUE
  LEFT JOIN profiles pr ON po.author_id = pr.id
  WHERE
    (
      p_all_realms
      OR po.realm_id = COALESCE(
        p_realm_id,
        (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1)
      )
    )
    AND (
      p_search IS NULL
      OR po.title ILIKE '%' || p_search || '%'
      OR po.content ILIKE '%' || p_search || '%'
    )
    AND (p_tags IS NULL OR po.tags && p_tags)
    AND (
      p_hub_ids IS NULL
      OR array_length(p_hub_ids, 1) IS NULL
      OR EXISTS (
        SELECT 1
        FROM post_hubs ph
        WHERE ph.post_id = po.id
          AND ph.hub_id = ANY (p_hub_ids)
      )
    )
  ORDER BY
    CASE
      WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM po.created_at)
      WHEN p_sort = 'popular' THEN (po.likes_count + po.comments_count)::numeric
      WHEN p_sort = 'trending' THEN (po.likes_count + po.views)::numeric
      ELSE EXTRACT(EPOCH FROM po.created_at)
    END DESC
  LIMIT p_take OFFSET p_skip;
END;
$function$;

COMMENT ON FUNCTION public.search_posts(text, text[], text, integer, integer, uuid, uuid[], uuid, boolean)
  IS 'Search/filter posts; p_all_realms=true ignores realm; returns realm_id and realm-aware author profile for UI.';

-- search_discussions: realm-aware author
CREATE OR REPLACE FUNCTION public.search_discussions(
  p_search text DEFAULT NULL::text,
  p_tags text[] DEFAULT NULL::text[],
  p_type text DEFAULT NULL::text,
  p_status text DEFAULT NULL::text,
  p_sort text DEFAULT 'newest'::text,
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL::uuid,
  p_realm_id uuid DEFAULT NULL::uuid,
  p_all_realms boolean DEFAULT false,
  p_category_id uuid DEFAULT NULL::uuid
)
RETURNS TABLE(
  id uuid,
  title text,
  content text,
  author_id uuid,
  status text,
  is_pinned boolean,
  category_id uuid,
  tags text[],
  type text,
  replies_count integer,
  views integer,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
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
SET search_path = 'public'
AS $function$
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
    d.tags,
    d.type,
    d.replies_count,
    d.views,
    d.created_at,
    d.updated_at,
    jsonb_build_object(
      'id', dp.user_id,
      'username', dp.display_name,
      'nickname', dp.display_name,
      'display_name', dp.display_name,
      'tag', dp.tag,
      'avatar', dp.avatar_url,
      'avatar_url', dp.avatar_url,
      'role', pr.role
    ) AS author,
    EXISTS (
      SELECT 1
      FROM discussion_replies dr
      WHERE dr.discussion_id = d.id
        AND dr.is_accepted = true
    ) AS has_accepted_reply,
    COUNT(*) OVER() AS total_count,
    COALESCE(d.likes_count, 0)::integer,
    COALESCE(d.dislikes_count, 0)::integer,
    COALESCE(d.reaction_counts, '{}'::jsonb) AS reaction_counts,
    CASE
      WHEN p_user_id IS NOT NULL THEN (
        SELECT dr2.reaction
        FROM discussion_reactions dr2
        WHERE dr2.discussion_id = d.id
          AND dr2.user_id = p_user_id
        LIMIT 1
      )
      ELSE NULL
    END AS user_reaction,
    d.realm_id
  FROM discussions d
  LEFT JOIN LATERAL public.get_display_profile(
    d.author_id,
    COALESCE(p_realm_id, d.realm_id)
  ) AS dp ON TRUE
  LEFT JOIN profiles pr ON d.author_id = pr.id
  WHERE
    (
      p_all_realms
      OR d.realm_id = COALESCE(
        p_realm_id,
        (SELECT r.id FROM public.realms r WHERE r.slug = 'it' LIMIT 1)
      )
    )
    AND (
      p_search IS NULL
      OR d.title ILIKE '%' || p_search || '%'
      OR d.content ILIKE '%' || p_search || '%'
    )
    AND (p_status IS NULL OR d.status = p_status)
    AND (p_type IS NULL OR d.type = p_type)
    AND (p_category_id IS NULL OR d.category_id = p_category_id)
    AND (p_tags IS NULL OR d.tags && p_tags)
  ORDER BY
    d.is_pinned DESC,
    CASE
      WHEN p_sort = 'unanswered' THEN
        CASE
          WHEN EXISTS (
            SELECT 1
            FROM discussion_replies dr
            WHERE dr.discussion_id = d.id
              AND dr.is_accepted = true
          )
          THEN 1
          ELSE 0
        END
      ELSE 0
    END ASC,
    CASE
      WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM d.created_at)
      WHEN p_sort = 'popular' THEN d.replies_count::numeric
      WHEN p_sort = 'active' THEN EXTRACT(EPOCH FROM d.updated_at)
      WHEN p_sort = 'unanswered' THEN d.replies_count::numeric
      ELSE EXTRACT(EPOCH FROM d.created_at)
    END DESC,
    d.created_at DESC
  LIMIT p_take OFFSET p_skip;
END;
$function$;

COMMENT ON FUNCTION public.search_discussions(text, text[], text, text, text, integer, integer, uuid, uuid, boolean, uuid)
  IS 'Search/filter discussions; p_all_realms=true ignores realm; returns realm_id and realm-aware author profile for UI.';

-- for_you_feed: realm-aware author in payloads for articles, posts, discussions
CREATE OR REPLACE FUNCTION public.for_you_feed(
  p_user_id uuid DEFAULT NULL::uuid,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE(
  id uuid,
  content_type text,
  realm_id uuid,
  sort_at timestamp with time zone,
  total_count bigint,
  payload jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH
  arts AS (
    SELECT
      a.id,
      'article'::text AS content_type,
      a.realm_id,
      a.published_at AS sort_at,
      jsonb_build_object(
        'id', a.id,
        'title', a.title,
        'content', NULL::text,
        'excerpt', a.excerpt,
        'author_id', a.author_id,
        'tags', COALESCE(a.tags, '{}'::text[]),
        'difficulty', a.difficulty,
        'preview_image', a.preview_image,
        'category', a.category,
        'publication_type', COALESCE(a.publication_type, 'article'),
        'likes_count', a.likes_count,
        'dislikes_count', a.dislikes_count,
        'views', a.views,
        'published_at', a.published_at,
        'created_at', a.created_at,
        'updated_at', a.updated_at,
        'author', jsonb_build_object(
          'id', adp.user_id,
          'username', adp.display_name,
          'nickname', adp.display_name,
          'display_name', adp.display_name,
          'tag', adp.tag,
          'avatar', adp.avatar_url,
          'avatar_url', adp.avatar_url
        ),
        'user_reaction', CASE
          WHEN p_user_id IS NOT NULL THEN (
            SELECT reaction::text
            FROM article_reactions ar
            WHERE ar.article_id = a.id
              AND ar.user_id = p_user_id
            LIMIT 1
          )
          ELSE NULL
        END,
        'total_count', 0::bigint,
        'hubs', COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug)
              ORDER BY h.sort_order
            )
            FROM article_hubs ah
            JOIN hubs h ON h.id = ah.hub_id
            WHERE ah.article_id = a.id
          ),
          '[]'::jsonb
        ),
        'reaction_counts', COALESCE(a.reaction_counts, '{}'::jsonb),
        'comments_count', COALESCE(a.comments_count, 0)::integer,
        'realm_id', a.realm_id
      ) AS payload
    FROM articles a
    LEFT JOIN LATERAL public.get_display_profile(
      a.author_id,
      a.realm_id
    ) AS adp ON TRUE
    WHERE a.published_at IS NOT NULL
  ),
  pos AS (
    SELECT
      po.id,
      'post'::text AS content_type,
      po.realm_id,
      po.created_at AS sort_at,
      jsonb_build_object(
        'id', po.id,
        'title', po.title,
        'content', po.content,
        'author_id', po.author_id,
        'image_url', po.image_url,
        'is_pinned', COALESCE(po.is_pinned, false),
        'edited_at', po.edited_at,
        'tags', COALESCE(po.tags, '{}'::text[]),
        'likes_count', po.likes_count,
        'dislikes_count', po.dislikes_count,
        'comments_count', po.comments_count,
        'views', po.views,
        'published_at', po.published_at,
        'created_at', po.created_at,
        'updated_at', po.updated_at,
        'author', jsonb_build_object(
          'id', pdp.user_id,
          'username', pdp.display_name,
          'nickname', pdp.display_name,
          'display_name', pdp.display_name,
          'tag', pdp.tag,
          'avatar', pdp.avatar_url,
          'avatar_url', pdp.avatar_url
        ),
        'user_reaction', CASE
          WHEN p_user_id IS NOT NULL THEN (
            SELECT reaction::text
            FROM post_reactions prr
            WHERE prr.post_id = po.id
              AND prr.user_id = p_user_id
            LIMIT 1
          )
          ELSE NULL
        END,
        'total_count', 0::bigint,
        'hubs', COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug)
            )
            FROM post_hubs ph
            JOIN hubs h ON h.id = ph.hub_id
            WHERE ph.post_id = po.id
          ),
          '[]'::jsonb
        ),
        'realm_id', po.realm_id,
        'blog', CASE
          WHEN bl.id IS NOT NULL THEN
            jsonb_build_object(
              'id', bl.id,
              'name', bl.name,
              'slug', bl.slug,
              'avatar_url', bl.avatar_url,
              'owner_id', bl.owner_id
            )
          ELSE NULL
        END,
        'blog_id', po.blog_id
      ) AS payload
    FROM posts po
    LEFT JOIN LATERAL public.get_display_profile(
      po.author_id,
      po.realm_id
    ) AS pdp ON TRUE
    LEFT JOIN blogs bl ON bl.id = po.blog_id
  ),
  disc AS (
    SELECT
      d.id,
      'discussion'::text AS content_type,
      d.realm_id,
      d.created_at AS sort_at,
      jsonb_build_object(
        'id', d.id,
        'title', d.title,
        'content', d.content,
        'author_id', d.author_id,
        'status', d.status,
        'is_pinned', d.is_pinned,
        'category_id', d.category_id,
        'replies_count', d.replies_count,
        'views', d.views,
        'created_at', d.created_at,
        'updated_at', d.updated_at,
        'author', jsonb_build_object(
          'id', ddp.user_id,
          'username', ddp.display_name,
          'nickname', ddp.display_name,
          'display_name', ddp.display_name,
          'tag', ddp.tag,
          'avatar', ddp.avatar_url,
          'avatar_url', ddp.avatar_url
        ),
        'has_accepted_reply', EXISTS(
          SELECT 1
          FROM discussion_replies dr
          WHERE dr.discussion_id = d.id
            AND dr.is_accepted = true
        ),
        'total_count', 0::bigint,
        'likes_count', COALESCE(d.likes_count, 0)::integer,
        'dislikes_count', COALESCE(d.dislikes_count, 0)::integer,
        'reaction_counts', COALESCE(d.reaction_counts, '{}'::jsonb),
        'user_reaction', CASE
          WHEN p_user_id IS NOT NULL THEN (
            SELECT dr2.reaction
            FROM discussion_reactions dr2
            WHERE dr2.discussion_id = d.id
              AND dr2.user_id = p_user_id
            LIMIT 1
          )
          ELSE NULL
        END,
        'realm_id', d.realm_id,
        'tags', '[]'::jsonb,
        'type', 'discussion',
        'accepted_reply_id', (
          SELECT dr4.id
          FROM discussion_replies dr4
          WHERE dr4.discussion_id = d.id
            AND dr4.is_accepted = true
          LIMIT 1
        ),
        'last_reply_at', (
          SELECT max(dr3.created_at)
          FROM discussion_replies dr3
          WHERE dr3.discussion_id = d.id
        ),
        'published_at', d.created_at
      ) AS payload
    FROM discussions d
    LEFT JOIN LATERAL public.get_display_profile(
      d.author_id,
      d.realm_id
    ) AS ddp ON TRUE
  ),
  unified AS (
    SELECT arts.id AS feed_id, arts.content_type, arts.realm_id, arts.sort_at, arts.payload FROM arts
    UNION ALL
    SELECT pos.id AS feed_id, pos.content_type, pos.realm_id, pos.sort_at, pos.payload FROM pos
    UNION ALL
    SELECT disc.id AS feed_id, disc.content_type, disc.realm_id, disc.sort_at, disc.payload FROM disc
  ),
  counted AS (
    SELECT
      u.feed_id,
      u.content_type,
      u.realm_id,
      u.sort_at,
      u.payload,
      COUNT(*) OVER () AS total_count
    FROM unified u
  )
  SELECT
    c.feed_id AS id,
    c.content_type,
    c.realm_id,
    c.sort_at,
    c.total_count,
    jsonb_set(c.payload, '{total_count}', to_jsonb(c.total_count::bigint)) AS payload
  FROM counted c
  ORDER BY c.sort_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$function$;

COMMENT ON FUNCTION public.for_you_feed(uuid, integer, integer)
  IS 'Unified \"For You\" feed across realms with realm-aware author profiles for articles, posts and discussions.';

