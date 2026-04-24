-- Ensure deleted articles are hidden everywhere and moderation works correctly
-- This is a consolidation of previous fixes that may not have been applied

-- =====================================================================
-- 1. get_user_articles: exclude soft-deleted articles
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_user_articles(
  p_user_id UUID,
  p_realm_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0,
  p_include_drafts BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  slug TEXT,
  excerpt TEXT,
  content TEXT,
  preview_image TEXT,
  tags TEXT[],
  difficulty TEXT,
  likes_count BIGINT,
  dislikes_count BIGINT,
  views BIGINT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  read_time_minutes INTEGER,
  category TEXT,
  reaction_counts JSONB,
  publication_type TEXT,
  comments_count BIGINT,
  realm_id UUID,
  author_id UUID,
  author_username TEXT,
  author_avatar_url TEXT,
  author_tag TEXT,
  user_reaction TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_user_id UUID;
BEGIN
    v_current_user_id := auth.uid();
    RETURN QUERY
    SELECT
        a.id,
        a.title,
        COALESCE(a.slug, ''),
        COALESCE(a.summary, '') AS excerpt,
        a.content,
        a.preview_image,
        a.tags,
        a.difficulty,
        COALESCE(a.likes_count, 0),
        COALESCE(a.dislikes_count, 0),
        COALESCE(a.views, 0),
        a.published_at,
        a.created_at,
        a.updated_at,
        a.read_time_minutes,
        a.category,
        COALESCE(a.reaction_counts, '{}'::jsonb),
        a.publication_type,
        COALESCE(a.comments_count, 0),
        a.realm_id,
        a.author_id,
        p.username AS author_username,
        p.avatar_url AS author_avatar_url,
        p.tag AS author_tag,
        r.reaction AS user_reaction
    FROM articles a
    JOIN profiles p ON a.author_id = p.id
    LEFT JOIN article_reactions r ON a.id = r.article_id AND r.user_id = v_current_user_id
    WHERE
        a.author_id = p_user_id
        AND a.moderation_status != 'deleted'
        AND (p_realm_id IS NULL OR a.realm_id = p_realm_id)
        AND (p_include_drafts = true OR a.published_at IS NOT NULL)
    ORDER BY a.published_at DESC NULLS LAST, a.created_at DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$;

-- =====================================================================
-- 2. get_user_articles_stats: exclude soft-deleted articles
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_user_articles_stats(
  p_user_id UUID,
  p_realm_id UUID DEFAULT NULL,
  p_include_drafts BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  total_articles BIGINT,
  published_articles BIGINT,
  draft_articles BIGINT,
  total_views BIGINT,
  total_likes BIGINT,
  total_dislikes BIGINT,
  total_comments BIGINT,
  total_reactions JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*)::BIGINT AS total_articles,
        COUNT(*) FILTER (WHERE published_at IS NOT NULL)::BIGINT AS published_articles,
        COUNT(*) FILTER (WHERE published_at IS NULL)::BIGINT AS draft_articles,
        COALESCE(SUM(views), 0)::BIGINT AS total_views,
        COALESCE(SUM(likes_count), 0)::BIGINT AS total_likes,
        COALESCE(SUM(dislikes_count), 0)::BIGINT AS total_dislikes,
        COALESCE(SUM(comments_count), 0)::BIGINT AS total_comments,
        COALESCE(jsonb_agg(DISTINCT reaction_counts) FILTER (WHERE reaction_counts IS NOT NULL), '{}'::jsonb) AS total_reactions
    FROM articles
    WHERE
        author_id = p_user_id
        AND moderation_status != 'deleted'
        AND (p_realm_id IS NULL OR realm_id = p_realm_id)
        AND (p_include_drafts = true OR published_at IS NOT NULL);
END;
$$;

-- =====================================================================
-- 3. for_you_feed: only show approved articles
-- =====================================================================
CREATE OR REPLACE FUNCTION public.for_you_feed(
  p_user_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  slug TEXT,
  excerpt TEXT,
  preview_image TEXT,
  tags TEXT[],
  difficulty TEXT,
  likes_count BIGINT,
  dislikes_count BIGINT,
  views BIGINT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  read_time_minutes INTEGER,
  category TEXT,
  reaction_counts JSONB,
  publication_type TEXT,
  comments_count BIGINT,
  realm_id UUID,
  author_id UUID,
  author_username TEXT,
  author_avatar_url TEXT,
  author_tag TEXT,
  user_reaction TEXT,
  content_type TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  WITH
  arts AS (
    SELECT
      a.id,
      a.title,
      COALESCE(a.slug, '') AS slug,
      COALESCE(a.summary, '') AS excerpt,
      a.preview_image,
      a.tags,
      a.difficulty,
      COALESCE(a.likes_count, 0) AS likes_count,
      COALESCE(a.dislikes_count, 0) AS dislikes_count,
      COALESCE(a.views, 0) AS views,
      a.published_at,
      a.created_at,
      a.read_time_minutes,
      a.category,
      COALESCE(a.reaction_counts, '{}'::jsonb) AS reaction_counts,
      a.publication_type,
      COALESCE(a.comments_count, 0) AS comments_count,
      a.realm_id,
      a.author_id,
      adp.username AS author_username,
      adp.avatar_url AS author_avatar_url,
      adp.tag AS author_tag,
      ar.reaction AS user_reaction,
      'article'::TEXT AS content_type
    FROM articles a
    LEFT JOIN LATERAL public.get_display_profile(
      a.author_id,
      a.realm_id
    ) AS adp ON TRUE
    LEFT JOIN article_reactions ar ON a.id = ar.article_id AND ar.user_id = p_user_id
    WHERE a.published_at IS NOT NULL
      AND a.moderation_status = 'approved'
    ORDER BY a.published_at DESC
    LIMIT p_limit OFFSET p_offset
  )
  SELECT * FROM arts;
END;
$$;
