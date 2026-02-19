-- Extend search_discussions to return reaction_counts, user_reaction, likes_count, dislikes_count
-- so list cards can show reactions without opening the discussion.

DROP FUNCTION IF EXISTS public.search_discussions(text, text[], text, text, text, integer, integer, uuid);

CREATE OR REPLACE FUNCTION public.search_discussions(
  p_search text DEFAULT NULL,
  p_tags text[] DEFAULT NULL,
  p_type text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_sort text DEFAULT 'newest',
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_user_id uuid DEFAULT NULL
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
AS $function$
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
  WHERE
    (p_search IS NULL OR d.title ILIKE '%' || p_search || '%' OR d.content ILIKE '%' || p_search || '%')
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
$function$;
