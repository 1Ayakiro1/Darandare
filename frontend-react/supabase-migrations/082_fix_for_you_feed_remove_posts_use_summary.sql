-- Fix for_you_feed: replace a.excerpt with a.summary, remove posts CTE (posts table doesn't exist)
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
        'excerpt', a.summary,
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
  IS 'Unified "For You" feed across realms with realm-aware author profiles for articles and discussions (posts removed - table does not exist).';
