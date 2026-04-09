-- Временная RPC функция без поля language
CREATE OR REPLACE FUNCTION public.search_articles_fixed(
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
