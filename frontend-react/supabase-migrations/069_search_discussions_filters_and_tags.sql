-- 069: Fix search_discussions filters (type, tags, category) and add unanswered sort.
-- - Adds p_category_id for channel filtering
-- - Uses p_type for discussions.type instead of category_id
-- - Applies tag filtering via d.tags && p_tags
-- - Implements 'unanswered' sort using has_accepted_reply and replies_count

DROP FUNCTION IF EXISTS public.search_discussions(
  text, text[], text, text, text, integer, integer, uuid, uuid, boolean
);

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
  p_all_realms boolean DEFAULT false,
  p_category_id uuid DEFAULT NULL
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
    d.tags,
    d.type,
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
    EXISTS(
      SELECT 1
      FROM discussion_replies dr
      WHERE dr.discussion_id = d.id
        AND dr.is_accepted = true
    ) AS has_accepted_reply,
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
    AND (p_type IS NULL OR d.type = p_type)
    AND (p_category_id IS NULL OR d.category_id = p_category_id)
    AND (p_tags IS NULL OR d.tags && p_tags)
  ORDER BY
    d.is_pinned DESC,
    CASE
      WHEN p_sort = 'unanswered' THEN
        CASE WHEN has_accepted_reply THEN 1 ELSE 0 END
      ELSE 0
    END ASC,
    CASE
      WHEN p_sort = 'newest' THEN EXTRACT(EPOCH FROM d.created_at)
      WHEN p_sort = 'popular' THEN d.replies_count::NUMERIC
      WHEN p_sort = 'active' THEN EXTRACT(EPOCH FROM d.updated_at)
      WHEN p_sort = 'unanswered' THEN d.replies_count::NUMERIC
      ELSE EXTRACT(EPOCH FROM d.created_at)
    END DESC,
    d.created_at DESC
  LIMIT p_take OFFSET p_skip;
END;
$$;

COMMENT ON FUNCTION public.search_discussions IS 'Search discussions; supports type, tags, category_id and p_all_realms; returns realm_id for UI.';

