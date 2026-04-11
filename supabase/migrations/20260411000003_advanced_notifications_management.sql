-- Расширенные функции для управления уведомлениями
-- Добавляет функции для администрирования, массовых операций и аналитики

-- Функция для удаления старых прочитанных уведомлений
CREATE OR REPLACE FUNCTION cleanup_old_notifications(
    p_days_old INTEGER DEFAULT 30,
    p_user_id UUID DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
    v_count INTEGER;
    v_current_user_id UUID;
    v_is_admin BOOLEAN := FALSE;
BEGIN
    v_current_user_id := auth.uid();
    
    -- Проверяем, является ли пользователь администратором
    SELECT role = 'admin' INTO v_is_admin 
    FROM profiles 
    WHERE id = v_current_user_id;
    
    -- Пользователь может удалять только свои уведомления, администратор - любые
    IF p_user_id IS NOT NULL AND p_user_id != v_current_user_id AND NOT v_is_admin THEN
        RAISE EXCEPTION 'Доступ запрещен';
    END IF;

    IF p_user_id IS NOT NULL THEN
        -- Удаляем старые уведомления конкретного пользователя
        DELETE FROM notifications 
        WHERE user_id = p_user_id 
            AND is_read = TRUE 
            AND read_at < NOW() - INTERVAL '1 day' * p_days_old;
    ELSE
        -- Администратор может удалять старые уведомления всех пользователей
        IF NOT v_is_admin THEN
            RAISE EXCEPTION 'Только администратор может удалять уведомления всех пользователей';
        END IF;
        
        DELETE FROM notifications 
        WHERE is_read = TRUE 
            AND read_at < NOW() - INTERVAL '1 day' * p_days_old;
    END IF;
    
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функция для создания системных уведомлений (только для администраторов)
CREATE OR REPLACE FUNCTION create_system_notification(
    p_title TEXT,
    p_message TEXT,
    p_target_user_ids UUID[] DEFAULT NULL,
    p_metadata JSONB DEFAULT NULL,
    p_realm_id UUID DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
    v_current_user_id UUID;
    v_is_admin BOOLEAN := FALSE;
    v_count INTEGER := 0;
    v_user_record RECORD;
    v_notification_id UUID;
BEGIN
    v_current_user_id := auth.uid();
    
    -- Проверяем, является ли пользователь администратором
    SELECT role = 'admin' INTO v_is_admin 
    FROM profiles 
    WHERE id = v_current_user_id;
    
    IF NOT v_is_admin THEN
        RAISE EXCEPTION 'Только администраторы могут создавать системные уведомления';
    END IF;

    -- Если указаны конкретные пользователи
    IF p_target_user_ids IS NOT NULL THEN
        FOR v_user_record IN 
            SELECT unnest(p_target_user_ids) AS user_id
        LOOP
            v_notification_id := create_notification(
                v_user_record.user_id,
                'system_announcement',
                v_current_user_id,
                NULL,
                NULL,
                NULL,
                jsonb_build_object(
                    'title', p_title,
                    'message', p_message,
                    'metadata', p_metadata
                ),
                p_realm_id
            );
            IF v_notification_id IS NOT NULL THEN
                v_count := v_count + 1;
            END IF;
        END LOOP;
    ELSE
        -- Отправляем всем активным пользователям
        FOR v_user_record IN 
            SELECT id AS user_id FROM profiles WHERE role IN ('user', 'admin', 'moderator')
        LOOP
            v_notification_id := create_notification(
                v_user_record.user_id,
                'system_announcement',
                v_current_user_id,
                NULL,
                NULL,
                NULL,
                jsonb_build_object(
                    'title', p_title,
                    'message', p_message,
                    'metadata', p_metadata
                ),
                p_realm_id
            );
            IF v_notification_id IS NOT NULL THEN
                v_count := v_count + 1;
            END IF;
        END LOOP;
    END IF;
    
    RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функция для получения статистики уведомлений (для администраторов)
CREATE OR REPLACE FUNCTION get_notifications_stats(
    p_days_back INTEGER DEFAULT 30,
    p_realm_id UUID DEFAULT NULL
)
RETURNS TABLE (
    date DATE,
    total_notifications BIGINT,
    unread_notifications BIGINT,
    by_type JSONB,
    top_users JSONB
) LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_current_user_id UUID;
    v_is_admin BOOLEAN := FALSE;
BEGIN
    v_current_user_id := auth.uid();
    
    -- Проверяем, является ли пользователь администратором
    SELECT role = 'admin' INTO v_is_admin 
    FROM profiles 
    WHERE id = v_current_user_id;
    
    IF NOT v_is_admin THEN
        RAISE EXCEPTION 'Только администраторы могут просматривать статистику';
    END IF;

    RETURN QUERY
    SELECT 
        DATE(n.created_at) AS date,
        COUNT(*)::BIGINT AS total_notifications,
        COUNT(*) FILTER (WHERE NOT n.is_read)::BIGINT AS unread_notifications,
        jsonb_object_agg(n.type, type_count) AS by_type,
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'user_id', user_id,
                    'username', p.username,
                    'count', notification_count
                )
            )
            FROM (
                SELECT 
                    n.user_id,
                    p.username,
                    COUNT(*) AS notification_count
                FROM notifications n
                JOIN profiles p ON n.user_id = p.id
                WHERE DATE(n.created_at) = DATE(outer_n.created_at)
                    AND (p_realm_id IS NULL OR n.realm_id = p_realm_id)
                GROUP BY n.user_id, p.username
                ORDER BY notification_count DESC
                LIMIT 5
            ) top_stats
        ) AS top_users
    FROM notifications outer_n
    WHERE outer_n.created_at >= NOW() - INTERVAL '1 day' * p_days_back
        AND (p_realm_id IS NULL OR outer_n.realm_id = p_realm_id)
    GROUP BY DATE(outer_n.created_at)
    ORDER BY date DESC;
END;
$$;

-- Функция для批量操作 с уведомлениями
CREATE OR REPLACE FUNCTION bulk_notification_operations(
    p_operation TEXT, -- 'mark_read', 'mark_unread', 'delete'
    p_notification_ids UUID[],
    p_user_id UUID DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
    v_current_user_id UUID;
    v_count INTEGER;
    v_is_admin BOOLEAN := FALSE;
BEGIN
    v_current_user_id := auth.uid();
    
    -- Проверяем, является ли пользователь администратором
    SELECT role = 'admin' INTO v_is_admin 
    FROM profiles 
    WHERE id = v_current_user_id;
    
    -- Определяем, для какого пользователя выполняем операцию
    IF p_user_id IS NULL THEN
        p_user_id := v_current_user_id;
    ELSIF p_user_id != v_current_user_id AND NOT v_is_admin THEN
        RAISE EXCEPTION 'Доступ запрещен';
    END IF;

    CASE p_operation
        WHEN 'mark_read' THEN
            UPDATE notifications 
            SET is_read = TRUE, read_at = NOW()
            WHERE user_id = p_user_id 
                AND id = ANY(p_notification_ids)
                AND is_read = FALSE;
            GET DIAGNOSTICS v_count = ROW_COUNT;
            
        WHEN 'mark_unread' THEN
            UPDATE notifications 
            SET is_read = FALSE, read_at = NULL
            WHERE user_id = p_user_id 
                AND id = ANY(p_notification_ids)
                AND is_read = TRUE;
            GET DIAGNOSTICS v_count = ROW_COUNT;
            
        WHEN 'delete' THEN
            DELETE FROM notifications 
            WHERE user_id = p_user_id 
                AND id = ANY(p_notification_ids);
            GET DIAGNOSTICS v_count = ROW_COUNT;
            
        ELSE
            RAISE EXCEPTION 'Неподдерживаемая операция: %', p_operation;
    END CASE;
    
    RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функция для получения уведомлений с расширенной фильтрацией
CREATE OR REPLACE FUNCTION get_notifications_filtered(
    p_user_id UUID,
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0,
    p_filters JSONB DEFAULT '{}' -- {'types': ['comment', 'like'], 'date_from': '2024-01-01', 'date_to': '2024-12-31', 'unread_only': false}
)
RETURNS TABLE (
    id UUID,
    type TEXT,
    actor_id UUID,
    actor_username TEXT,
    actor_avatar_url TEXT,
    article_id UUID,
    article_title TEXT,
    article_slug TEXT,
    comment_id UUID,
    comment_content TEXT,
    discussion_id UUID,
    discussion_title TEXT,
    metadata JSONB,
    is_read BOOLEAN,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    realm_id UUID,
    realm_name TEXT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_current_user_id UUID;
    v_types TEXT[];
    v_date_from TIMESTAMPTZ;
    v_date_to TIMESTAMPTZ;
    v_unread_only BOOLEAN;
BEGIN
    -- Проверяем, что пользователь запрашивает свои уведомления
    v_current_user_id := auth.uid();
    IF v_current_user_id IS NULL OR v_current_user_id != p_user_id THEN
        RAISE EXCEPTION 'Доступ запрещен';
    END IF;

    -- Извлекаем фильтры
    v_types := (p_filters->>'types')::TEXT[];
    v_date_from := (p_filters->>'date_from')::TIMESTAMPTZ;
    v_date_to := (p_filters->>'date_to')::TIMESTAMPTZ;
    v_unread_only := COALESCE((p_filters->>'unread_only')::BOOLEAN, FALSE);

    RETURN QUERY
    SELECT 
        n.id,
        n.type,
        n.actor_id,
        actor.username,
        actor.avatar_url,
        n.article_id,
        article.title,
        article.slug,
        n.comment_id,
        CASE 
            WHEN c.content IS NOT NULL THEN 
                CASE 
                    WHEN length(c.content) > 100 THEN substring(c.content, 1, 100) || '...'
                    ELSE c.content
                END
            ELSE NULL
        END,
        n.discussion_id,
        discussion.title,
        n.metadata,
        n.is_read,
        n.read_at,
        n.created_at,
        n.realm_id,
        realm.name
    FROM notifications n
    LEFT JOIN profiles actor ON n.actor_id = actor.id
    LEFT JOIN articles article ON n.article_id = article.id
    LEFT JOIN comments c ON n.comment_id = c.id
    LEFT JOIN discussions discussion ON n.discussion_id = discussion.id
    LEFT JOIN realms realm ON n.realm_id = realm.id
    WHERE n.user_id = p_user_id
        AND (v_unread_only IS FALSE OR n.is_read = FALSE)
        AND (v_types IS NULL OR n.type = ANY(v_types))
        AND (v_date_from IS NULL OR n.created_at >= v_date_from)
        AND (v_date_to IS NULL OR n.created_at <= v_date_to)
    ORDER BY n.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- Функция для уведомлений о новых статьях в блогах
CREATE OR REPLACE FUNCTION notify_blog_new_article()
RETURNS TRIGGER AS $$
DECLARE
    v_blog_owner_id UUID;
    v_notification_id UUID;
    v_subscriber RECORD;
BEGIN
    -- Получаем блог статьи
    SELECT b.owner_id INTO v_blog_owner_id
    FROM blogs b
    JOIN article_hubs ah ON b.id = ah.blog_id
    WHERE ah.article_id = NEW.id;
    
    -- Если статья принадлежит блогу, уведомляем подписчиков
    IF v_blog_owner_id IS NOT NULL THEN
        FOR v_subscriber IN 
            SELECT bs.user_id 
            FROM blog_subscriptions bs
            JOIN blog_hubs bh ON bs.blog_id = bh.blog_id
            JOIN article_hubs ah ON bh.blog_id = ah.blog_id
            WHERE ah.article_id = NEW.id
        LOOP
            -- Не уведомляем автора статьи о его собственной статье
            IF v_subscriber.user_id != NEW.author_id THEN
                v_notification_id := create_notification(
                    v_subscriber.user_id,
                    'blog_new_post',
                    NEW.author_id,
                    NEW.id,
                    NULL,
                    NULL,
                    jsonb_build_object(
                        'message', 'Новая статья в блоге',
                        'article_id', NEW.id
                    ),
                    NEW.realm_id
                );
            END IF;
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Создаем триггер для новых статей в блогах
DROP TRIGGER IF EXISTS blog_articles_notification_trigger ON articles;
CREATE TRIGGER blog_articles_notification_trigger
    AFTER INSERT ON articles
    FOR EACH ROW
    EXECUTE FUNCTION notify_blog_new_article();

-- Функция для уведомлений о добавлении статьи в коллекцию
CREATE OR REPLACE FUNCTION notify_article_added_to_collection()
RETURNS TRIGGER AS $$
DECLARE
    v_article_author_id UUID;
    v_notification_id UUID;
BEGIN
    -- Получаем автора статьи
    SELECT author_id INTO v_article_author_id
    FROM articles WHERE id = NEW.article_id;
    
    IF v_article_author_id IS NOT NULL THEN
        v_notification_id := create_notification(
            v_article_author_id,
            'article_added_to_collection',
            auth.uid(),
            NEW.article_id,
            NULL,
            NULL,
            jsonb_build_object(
                'message', 'Вашу статью добавили в коллекцию',
                'collection_id', NEW.collection_id
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Выдаем права на выполнение новых функций
GRANT EXECUTE ON FUNCTION cleanup_old_notifications TO authenticated;
GRANT EXECUTE ON FUNCTION create_system_notification TO authenticated;
GRANT EXECUTE ON FUNCTION get_notifications_stats TO authenticated;
GRANT EXECUTE ON FUNCTION bulk_notification_operations TO authenticated;
GRANT EXECUTE ON FUNCTION get_notifications_filtered TO authenticated;
