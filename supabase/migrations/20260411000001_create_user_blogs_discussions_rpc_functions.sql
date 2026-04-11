-- Создаем RPC функции для получения блогов и обсуждений пользователя
-- Эти функции оптимизированы для производительности и используют правильные индексы

-- RPC функция для получения блогов пользователя
CREATE OR REPLACE FUNCTION get_user_blogs(
    p_user_id UUID,
    p_realm_id UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0,
    p_include_drafts BOOLEAN DEFAULT false
)
RETURNS TABLE (
    id UUID,
    name TEXT,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    views BIGINT,
    subscribers_count BIGINT,
    realm_id UUID,
    owner_id UUID,
    owner_username TEXT,
    owner_avatar_url TEXT,
    owner_tag TEXT,
    is_private BOOLEAN,
    allow_comments BOOLEAN,
    allow_subscriptions BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b.id,
        b.name,
        b.description,
        b.created_at,
        b.updated_at,
        COALESCE(b.views, 0) as views,
        COALESCE(b.subscribers_count, 0) as subscribers_count,
        b.realm_id,
        b.owner_id,
        p.username as owner_username,
        p.avatar_url as owner_avatar_url,
        p.tag as owner_tag,
        b.is_private,
        b.allow_comments,
        b.allow_subscriptions
    FROM blogs b
    JOIN profiles p ON b.owner_id = p.id
    WHERE 
        b.owner_id = p_user_id
        AND (p_realm_id IS NULL OR b.realm_id = p_realm_id)
        AND (p_include_drafts = true OR b.is_private = false)
    ORDER BY b.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- RPC функция для получения статистики блогов пользователя
CREATE OR REPLACE FUNCTION get_user_blogs_stats(
    p_user_id UUID,
    p_realm_id UUID DEFAULT NULL,
    p_include_drafts BOOLEAN DEFAULT false
)
RETURNS TABLE (
    total_blogs BIGINT,
    public_blogs BIGINT,
    private_blogs BIGINT,
    total_subscribers BIGINT,
    total_views BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_blogs,
        COUNT(CASE WHEN is_private = false THEN 1 END) as public_blogs,
        COUNT(CASE WHEN is_private = true THEN 1 END) as private_blogs,
        COALESCE(SUM(subscribers_count), 0) as total_subscribers,
        COALESCE(SUM(views), 0) as total_views
    FROM blogs
    WHERE 
        owner_id = p_user_id
        AND (p_realm_id IS NULL OR realm_id = p_realm_id)
        AND (p_include_drafts = true OR is_private = false);
END;
$$;

-- RPC функция для получения обсуждений пользователя
CREATE OR REPLACE FUNCTION get_user_discussions(
    p_user_id UUID,
    p_realm_id UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0,
    p_include_drafts BOOLEAN DEFAULT false
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    content TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    published_at TIMESTAMP WITH TIME ZONE,
    views BIGINT,
    likes_count BIGINT,
    dislikes_count BIGINT,
    replies_count BIGINT,
    realm_id UUID,
    author_id UUID,
    author_username TEXT,
    author_avatar_url TEXT,
    author_tag TEXT,
    user_reaction TEXT,
    reaction_counts JSONB,
    is_pinned BOOLEAN,
    is_locked BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_user_id UUID;
BEGIN
    -- Получаем текущего пользователя для проверки реакций
    v_current_user_id := auth.uid();

    RETURN QUERY
    SELECT 
        d.id,
        d.title,
        d.content,
        d.created_at,
        d.updated_at,
        d.published_at,
        COALESCE(d.views, 0) as views,
        COALESCE(d.likes_count, 0) as likes_count,
        COALESCE(d.dislikes_count, 0) as dislikes_count,
        COALESCE(d.replies_count, 0) as replies_count,
        d.realm_id,
        d.author_id,
        p.username as author_username,
        p.avatar_url as author_avatar_url,
        p.tag as author_tag,
        r.code as user_reaction,
        COALESCE(d.reaction_counts, '{}'::jsonb) as reaction_counts,
        d.is_pinned,
        d.is_locked
    FROM discussions d
    JOIN profiles p ON d.author_id = p.id
    LEFT JOIN discussion_reactions r ON d.id = r.discussion_id AND r.user_id = v_current_user_id
    WHERE 
        d.author_id = p_user_id
        AND (p_realm_id IS NULL OR d.realm_id = p_realm_id)
        AND (p_include_drafts = true OR d.published_at IS NOT NULL)
    ORDER BY d.published_at DESC NULLS LAST, d.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- RPC функция для получения статистики обсуждений пользователя
CREATE OR REPLACE FUNCTION get_user_discussions_stats(
    p_user_id UUID,
    p_realm_id UUID DEFAULT NULL,
    p_include_drafts BOOLEAN DEFAULT false
)
RETURNS TABLE (
    total_discussions BIGINT,
    published_discussions BIGINT,
    draft_discussions BIGINT,
    total_views BIGINT,
    total_likes BIGINT,
    total_dislikes BIGINT,
    total_replies BIGINT,
    total_reactions JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_discussions,
        COUNT(CASE WHEN published_at IS NOT NULL THEN 1 END) as published_discussions,
        COUNT(CASE WHEN published_at IS NULL THEN 1 END) as draft_discussions,
        COALESCE(SUM(views), 0) as total_views,
        COALESCE(SUM(likes_count), 0) as total_likes,
        COALESCE(SUM(dislikes_count), 0) as total_dislikes,
        COALESCE(SUM(replies_count), 0) as total_replies,
        COALESCE(
            jsonb_object_agg(
                reaction_type,
                reaction_count
            ) FILTER (WHERE reaction_type IS NOT NULL),
            '{}'::jsonb
        ) as total_reactions
    FROM discussions
    WHERE 
        author_id = p_user_id
        AND (p_realm_id IS NULL OR realm_id = p_realm_id)
        AND (p_include_drafts = true OR published_at IS NOT NULL);
END;
$$;

-- Создаем индексы для оптимизации производительности блогов
CREATE INDEX IF NOT EXISTS idx_blogs_owner_created_realm 
ON blogs(owner_id, created_at DESC, realm_id);

CREATE INDEX IF NOT EXISTS idx_blogs_owner_realm 
ON blogs(owner_id, realm_id);

-- Создаем индексы для оптимизации производительности обсуждений
CREATE INDEX IF NOT EXISTS idx_discussions_author_published_realm 
ON discussions(author_id, published_at DESC, realm_id) 
WHERE published_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_discussions_author_realm 
ON discussions(author_id, realm_id);

-- Предоставляем права на выполнение функций
GRANT EXECUTE ON FUNCTION get_user_blogs TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_blogs_stats TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_discussions TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_discussions_stats TO authenticated;

-- Добавляем комментарии для документации
COMMENT ON FUNCTION get_user_blogs IS 'Получает блоги пользователя с полной информацией, поддерживает фильтрацию по realm и пагинацию';
COMMENT ON FUNCTION get_user_blogs_stats IS 'Получает статистику по блогам пользователя, включая общее количество, подписчиков и просмотры';
COMMENT ON FUNCTION get_user_discussions IS 'Получает обсуждения пользователя с полной информацией, поддерживает фильтрацию по realm и пагинацию';
COMMENT ON FUNCTION get_user_discussions_stats IS 'Получает статистику по обсуждениям пользователя, включая общее количество, просмотры, лайки и ответы';
