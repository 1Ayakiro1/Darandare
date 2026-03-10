-- 077: for_you_feed — add image_url, is_pinned, edited_at to post payload so PostCard shows preview on For You page
CREATE OR REPLACE FUNCTION public.for_you_feed(
  p_user_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE(
  id uuid,
  content_type text,
  realm_id uuid,
  sort_at timestamptz,
  total_count bigint,
  payload jsonb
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
      a.published_at AS sort_at,
      jsonb_build_object(
        'id', a.id,
        'title', a.title,
        'content', NULL::text,
        'excerpt', a.excerpt,
        'author_id', a.author_id,
        'tags', COALESCE(a.tags, '{}'),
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
          'id', p.id, 'username', p.username, 'nickname', p.nickname, 'tag', p.tag,
          'avatar', p.avatar, 'avatar_url', p.avatar_url
        ),
        'user_reaction', CASE WHEN p_user_id IS NOT NULL THEN
          (SELECT reaction::text FROM article_reactions ar WHERE ar.article_id = a.id AND ar.user_id = p_user_id LIMIT 1)
        ELSE NULL END,
        'total_count', 0::bigint,
        'hubs', COALESCE(
          (SELECT jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug) ORDER BY h.sort_order)
           FROM article_hubs ah JOIN hubs h ON h.id = ah.hub_id WHERE ah.article_id = a.id),
          '[]'::jsonb
        ),
        'reaction_counts', COALESCE(a.reaction_counts, '{}'::jsonb),
        'comments_count', COALESCE(a.comments_count, 0)::integer,
        'realm_id', a.realm_id
      ) AS payload
    FROM articles a
    LEFT JOIN profiles p ON a.author_id = p.id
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
        'tags', COALESCE(po.tags, '{}'),
        'likes_count', po.likes_count,
        'dislikes_count', po.dislikes_count,
        'comments_count', po.comments_count,
        'views', po.views,
        'published_at', po.published_at,
        'created_at', po.created_at,
        'updated_at', po.updated_at,
        'author', jsonb_build_object(
          'id', pr.id, 'username', pr.username, 'nickname', pr.nickname, 'tag', pr.tag,
          'avatar', pr.avatar, 'avatar_url', pr.avatar_url, 'role', pr.role
        ),
        'user_reaction', CASE WHEN p_user_id IS NOT NULL THEN
          (SELECT reaction::text FROM post_reactions prr WHERE prr.post_id = po.id AND prr.user_id = p_user_id LIMIT 1)
        ELSE NULL END,
        'total_count', 0::bigint,
        'hubs', COALESCE(
          (SELECT jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'slug', h.slug))
           FROM post_hubs ph JOIN hubs h ON h.id = ph.hub_id WHERE ph.post_id = po.id),
          '[]'::jsonb
        ),
        'realm_id', po.realm_id,
        'blog', CASE WHEN bl.id IS NOT NULL THEN
          jsonb_build_object('id', bl.id, 'name', bl.name, 'slug', bl.slug, 'avatar_url', bl.avatar_url, 'owner_id', bl.owner_id)
        ELSE NULL END,
        'blog_id', po.blog_id
      ) AS payload
    FROM posts po
    LEFT JOIN profiles pr ON po.author_id = pr.id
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
          'id', pr.id, 'username', pr.username, 'nickname', pr.nickname, 'tag', pr.tag,
          'avatar', pr.avatar, 'avatar_url', pr.avatar_url, 'role', pr.role
        ),
        'has_accepted_reply', EXISTS(SELECT 1 FROM discussion_replies dr WHERE dr.discussion_id = d.id AND dr.is_accepted = true),
        'total_count', 0::bigint,
        'likes_count', COALESCE(d.likes_count, 0)::integer,
        'dislikes_count', COALESCE(d.dislikes_count, 0)::integer,
        'reaction_counts', COALESCE(d.reaction_counts, '{}'::jsonb),
        'user_reaction', CASE WHEN p_user_id IS NOT NULL THEN
          (SELECT dr2.reaction FROM discussion_reactions dr2 WHERE dr2.discussion_id = d.id AND dr2.user_id = p_user_id LIMIT 1)
        ELSE NULL END,
        'realm_id', d.realm_id,
        'tags', '[]'::jsonb,
        'type', 'discussion',
        'accepted_reply_id', (SELECT dr4.id FROM discussion_replies dr4 WHERE dr4.discussion_id = d.id AND dr4.is_accepted = true LIMIT 1),
        'last_reply_at', (SELECT max(dr3.created_at) FROM discussion_replies dr3 WHERE dr3.discussion_id = d.id),
        'published_at', d.created_at
      ) AS payload
    FROM discussions d
    LEFT JOIN profiles pr ON d.author_id = pr.id
  ),
  unified AS (
    SELECT arts.id AS feed_id, arts.content_type, arts.realm_id, arts.sort_at, arts.payload FROM arts
    UNION ALL
    SELECT pos.id AS feed_id, pos.content_type, pos.realm_id, pos.sort_at, pos.payload FROM pos
    UNION ALL
    SELECT disc.id AS feed_id, disc.content_type, disc.realm_id, disc.sort_at, disc.payload FROM disc
  ),
  counted AS (
    SELECT u.feed_id, u.content_type, u.realm_id, u.sort_at, u.payload, COUNT(*) OVER() AS total_count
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
$$;

COMMENT ON FUNCTION public.for_you_feed IS 'Unified For You feed with full payloads per type; post payload includes image_url, is_pinned, edited_at, blog.owner_id for native PostCard preview.';
