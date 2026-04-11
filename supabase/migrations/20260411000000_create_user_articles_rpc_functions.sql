-- Создаем RPC функции для получения статей пользователя
-- Эти функции оптимизированы для производительности и используют правильные индексы

-- RPC функция для получения статей пользователя с полной информацией
CREATE OR REPLACE FUNCTION get_user_articles(
    p_user_id UUID,
    p_realm_id UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0,
    p_include_drafts BOOLEAN DEFAULT false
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
    published_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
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
    -- Получаем текущего пользователя для проверки реакций
    v_current_user_id := auth.uid();

    RETURN QUERY
    SELECT 
        a.id,
        a.title,
        a.slug,
        a.excerpt,
        a.content,
        a.preview_image,
        a.tags,
        a.difficulty,
        COALESCE(a.likes_count, 0) as likes_count,
        COALESCE(a.dislikes_count, 0) as dislikes_count,
        COALESCE(a.views, 0) as views,
        a.published_at,
        a.created_at,
        a.updated_at,
        a.read_time_minutes,
        a.category,
        COALESCE(a.reaction_counts, '{}'::jsonb) as reaction_counts,
        a.publication_type,
        COALESCE(a.comments_count, 0) as comments_count,
        a.realm_id,
        a.author_id,
        p.username as author_username,
        p.avatar_url as author_avatar_url,
        p.tag as author_tag,
        r.code as user_reaction
    FROM articles a
    JOIN profiles p ON a.author_id = p.id
    LEFT JOIN article_reactions r ON a.id = r.article_id AND r.user_id = v_current_user_id
    WHERE 
        a.author_id = p_user_id
        AND (p_realm_id IS NULL OR a.realm_id = p_realm_id)
        AND (p_include_drafts = true OR a.published_at IS NOT NULL)
    ORDER BY a.published_at DESC NULLS LAST, a.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- RPC функция для получения статистики статей пользователя
CREATE OR REPLACE FUNCTION get_user_articles_stats(
    p_user_id UUID,
    p_realm_id UUID DEFAULT NULL,
    p_include_drafts BOOLEAN DEFAULT false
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
        COUNT(*) as total_articles,
        COUNT(CASE WHEN published_at IS NOT NULL THEN 1 END) as published_articles,
        COUNT(CASE WHEN published_at IS NULL THEN 1 END) as draft_articles,
        COALESCE(SUM(views), 0) as total_views,
        COALESCE(SUM(likes_count), 0) as total_likes,
        COALESCE(SUM(dislikes_count), 0) as total_dislikes,
        COALESCE(SUM(comments_count), 0) as total_comments,
        COALESCE(
            jsonb_object_agg(
                reaction_type,
                reaction_count
            ) FILTER (WHERE reaction_type IS NOT NULL),
            '{}'::jsonb
        ) as total_reactions
    FROM articles
    WHERE 
        author_id = p_user_id
        AND (p_realm_id IS NULL OR realm_id = p_realm_id)
        AND (p_include_drafts = true OR published_at IS NOT NULL);
END;
$$;

-- Создаем индексы для оптимизации производительности
CREATE INDEX IF NOT EXISTS idx_articles_author_published_realm 
ON articles(author_id, published_at DESC, realm_id) 
WHERE published_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_articles_author_realm 
ON articles(author_id, realm_id);

-- Предоставляем права на выполнение функций
GRANT EXECUTE ON FUNCTION get_user_articles TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_articles_stats TO authenticated;

-- Добавляем комментарии для документации
COMMENT ON FUNCTION get_user_articles IS 'Получает статьи пользователя с полной информацией, поддерживает фильтрацию по realm и пагинацию';
COMMENT ON FUNCTION get_user_articles_stats IS 'Получает статистику по статьям пользователя, включая общее количество, просмотры, лайки и комментарии';
