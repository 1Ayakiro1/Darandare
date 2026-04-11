-- Улучшенная система уведомлений
-- Создает новые RPC функции для эффективной работы с уведомлениями
-- и улучшает существующую структуру

-- Сначала удаляем старые неэффективные функции
DROP FUNCTION IF EXISTS public.create_article_like_notification CASCADE;
DROP FUNCTION IF EXISTS public.create_comment_notification CASCADE;
DROP FUNCTION IF EXISTS public.create_comment_like_notification CASCADE;
DROP FUNCTION IF EXISTS public.create_follow_notification CASCADE;
DROP FUNCTION IF EXISTS public.create_article_published_notification CASCADE;

-- Улучшенная функция для получения уведомлений с пагинацией и фильтрацией
CREATE OR REPLACE FUNCTION get_user_notifications(
    p_user_id UUID,
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0,
    p_unread_only BOOLEAN DEFAULT FALSE,
    p_types TEXT[] DEFAULT NULL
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
BEGIN
    -- Проверяем, что пользователь запрашивает свои уведомления
    v_current_user_id := auth.uid();
    IF v_current_user_id IS NULL OR v_current_user_id != p_user_id THEN
        RAISE EXCEPTION 'Доступ запрещен';
    END IF;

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
        -- Берем первые 100 символов комментария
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
        AND (p_unread_only IS FALSE OR n.is_read = FALSE)
        AND (p_types IS NULL OR n.type = ANY(p_types))
    ORDER BY n.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- Функция для получения количества непрочитанных уведомлений по типам
CREATE OR REPLACE FUNCTION get_unread_notifications_count(
    p_user_id UUID
)
RETURNS TABLE (
    type TEXT,
    count BIGINT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_current_user_id UUID;
BEGIN
    v_current_user_id := auth.uid();
    IF v_current_user_id IS NULL OR v_current_user_id != p_user_id THEN
        RAISE EXCEPTION 'Доступ запрещен';
    END IF;

    RETURN QUERY
    SELECT 
        n.type,
        COUNT(*)::BIGINT
    FROM notifications n
    WHERE n.user_id = p_user_id AND n.is_read = FALSE
    GROUP BY n.type
    ORDER BY count DESC;
END;
$$;

-- Функция для отметки уведомлений как прочитанных
CREATE OR REPLACE FUNCTION mark_notifications_read(
    p_user_id UUID,
    p_notification_ids UUID[] DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
    v_current_user_id UUID;
    v_count INTEGER;
BEGIN
    v_current_user_id := auth.uid();
    IF v_current_user_id IS NULL OR v_current_user_id != p_user_id THEN
        RAISE EXCEPTION 'Доступ запрещен';
    END IF;

    IF p_notification_ids IS NOT NULL THEN
        -- Отмечаем конкретные уведомления
        UPDATE notifications 
        SET is_read = TRUE, read_at = NOW()
        WHERE user_id = p_user_id 
            AND id = ANY(p_notification_ids)
            AND is_read = FALSE;
        
        GET DIAGNOSTICS v_count = ROW_COUNT;
    ELSE
        -- Отмечаем все уведомления как прочитанные
        UPDATE notifications 
        SET is_read = TRUE, read_at = NOW()
        WHERE user_id = p_user_id 
            AND is_read = FALSE;
        
        GET DIAGNOSTICS v_count = ROW_COUNT;
    END IF;

    RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Улучшенная функция для создания уведомлений с проверкой дубликатов
CREATE OR REPLACE FUNCTION create_notification(
    p_user_id UUID,
    p_type TEXT,
    p_actor_id UUID DEFAULT NULL,
    p_article_id UUID DEFAULT NULL,
    p_comment_id UUID DEFAULT NULL,
    p_discussion_id UUID DEFAULT NULL,
    p_metadata JSONB DEFAULT NULL,
    p_realm_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_notification_id UUID;
    v_should_create BOOLEAN := TRUE;
    v_time_window INTERVAL := INTERVAL '1 hour';
BEGIN
    -- Проверяем настройки уведомлений пользователя
    IF NOT public.get_notification_preference(p_user_id, 
        CASE p_type
            WHEN 'comment' THEN 'comments'
            WHEN 'comment_reply' THEN 'comments'
            WHEN 'article_like' THEN 'reactions'
            WHEN 'comment_like' THEN 'reactions'
            WHEN 'post_reaction' THEN 'reactions'
            ELSE 'add_to_collection'
        END
    ) THEN
        RETURN NULL;
    END IF;

    -- Проверяем на дубликаты для некоторых типов уведомлений
    IF p_type IN ('article_like', 'comment_like', 'follow') THEN
        IF EXISTS (
            SELECT 1 FROM notifications 
            WHERE user_id = p_user_id 
                AND type = p_type 
                AND actor_id = p_actor_id
                AND (p_article_id IS NULL OR article_id = p_article_id)
                AND (p_comment_id IS NULL OR comment_id = p_comment_id)
                AND is_read = FALSE
                AND created_at > NOW() - v_time_window
        ) THEN
            v_should_create := FALSE;
        END IF;
    END IF;

    IF v_should_create THEN
        INSERT INTO notifications (
            user_id, type, actor_id, article_id, comment_id, 
            discussion_id, metadata, realm_id
        ) VALUES (
            p_user_id, p_type, p_actor_id, p_article_id, p_comment_id,
            p_discussion_id, p_metadata, p_realm_id
        ) RETURNING id INTO v_notification_id;
        
        RETURN v_notification_id;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Улучшенные триггерные функции для создания уведомлений

-- Триггер для лайков статей с умной агрегацией
CREATE OR REPLACE FUNCTION notify_article_like()
RETURNS TRIGGER AS $$
DECLARE
    v_article_author_id UUID;
    v_likes_count INTEGER;
    v_threshold INTEGER;
    v_should_notify BOOLEAN := false;
    v_notification_id UUID;
BEGIN
    -- Не уведомляем о лайках собственных статей
    SELECT author_id INTO v_article_author_id
    FROM articles WHERE id = NEW.article_id;
    
    IF v_article_author_id IS NULL OR v_article_author_id = NEW.user_id THEN 
        RETURN NEW; 
    END IF;

    -- Получаем текущее количество лайков
    SELECT likes_count INTO v_likes_count
    FROM articles WHERE id = NEW.article_id;

    -- Определяем пороги для уведомлений
    IF v_likes_count IN (1, 5, 10, 25, 50, 100, 500, 1000) THEN
        v_threshold := v_likes_count;
        
        -- Создаем уведомление с информацией о пороге
        v_notification_id := create_notification(
            v_article_author_id,
            'article_like',
            NEW.user_id,
            NEW.article_id,
            NULL,
            NULL,
            jsonb_build_object(
                'threshold', v_threshold, 
                'likesCount', v_likes_count,
                'message', CASE v_likes_count
                    WHEN 1 THEN 'Вашу статью лайкнули'
                    WHEN 5 THEN 'Вашу статью лайкнули 5 раз'
                    WHEN 10 THEN 'Вашу статью лайкнули 10 раз'
                    WHEN 25 THEN 'Вашу статью лайкнули 25 раз'
                    WHEN 50 THEN 'Вашу статью лайкнули 50 раз'
                    WHEN 100 THEN 'Вашу статью лайкнули 100 раз'
                    WHEN 500 THEN 'Вашу статью лайкнули 500 раз'
                    WHEN 1000 THEN 'Вашу статью лайкнули 1000 раз'
                END
            )
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для комментариев
CREATE OR REPLACE FUNCTION notify_comment()
RETURNS TRIGGER AS $$
DECLARE
    v_article_author_id UUID;
    v_parent_comment_author_id UUID;
    v_notification_id UUID;
BEGIN
    -- Получаем автора статьи
    SELECT author_id INTO v_article_author_id
    FROM articles WHERE id = NEW.article_id;

    -- Если это ответ на комментарий, получаем его автора
    IF NEW.parent_id IS NOT NULL THEN
        SELECT author_id INTO v_parent_comment_author_id
        FROM comments WHERE id = NEW.parent_id;
    END IF;

    -- Уведомляем автора статьи (если это не его комментарий и не ответ на его комментарий)
    IF v_article_author_id IS NOT NULL
       AND v_article_author_id != NEW.author_id
       AND (NEW.parent_id IS NULL OR v_parent_comment_author_id != v_article_author_id) THEN
        v_notification_id := create_notification(
            v_article_author_id,
            'comment',
            NEW.author_id,
            NEW.article_id,
            NEW.id,
            NULL,
            jsonb_build_object('message', 'Новый комментарий к вашей статье')
        );
    END IF;

    -- Уведомляем автора родительского комментария (если это ответ)
    IF v_parent_comment_author_id IS NOT NULL
       AND v_parent_comment_author_id != NEW.author_id THEN
        v_notification_id := create_notification(
            v_parent_comment_author_id,
            'comment_reply',
            NEW.author_id,
            NEW.article_id,
            NEW.id,
            NULL,
            jsonb_build_object('message', 'Ответ на ваш комментарий')
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для лайков комментариев
CREATE OR REPLACE FUNCTION notify_comment_like()
RETURNS TRIGGER AS $$
DECLARE
    v_comment_author_id UUID;
    v_notification_id UUID;
BEGIN
    SELECT author_id INTO v_comment_author_id
    FROM comments WHERE id = NEW.comment_id;

    IF v_comment_author_id IS NULL OR v_comment_author_id = NEW.user_id THEN 
        RETURN NEW; 
    END IF;

    v_notification_id := create_notification(
        v_comment_author_id,
        'comment_like',
        NEW.user_id,
        NULL,
        NEW.comment_id,
        NULL,
        jsonb_build_object('message', 'Ваш комментарий лайкнули')
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для подписок
CREATE OR REPLACE FUNCTION notify_follow()
RETURNS TRIGGER AS $$
DECLARE
    v_notification_id UUID;
BEGIN
    v_notification_id := create_notification(
        NEW.following_id,
        'follow',
        NEW.follower_id,
        NULL,
        NULL,
        NULL,
        jsonb_build_object('message', 'На вас подписались')
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Создаем индексы для оптимизации запросов
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_actor ON notifications(actor_id);

-- Обновляем существующие триггеры
DROP TRIGGER IF EXISTS article_reactions_notification_trigger ON article_reactions;
CREATE TRIGGER article_reactions_notification_trigger
    AFTER INSERT ON article_reactions
    FOR EACH ROW
    EXECUTE FUNCTION notify_article_like();

DROP TRIGGER IF EXISTS comments_notification_trigger ON comments;
CREATE TRIGGER comments_notification_trigger
    AFTER INSERT ON comments
    FOR EACH ROW
    EXECUTE FUNCTION notify_comment();

DROP TRIGGER IF EXISTS comment_reactions_notification_trigger ON comment_reactions;
CREATE TRIGGER comment_reactions_notification_trigger
    AFTER INSERT ON comment_reactions
    FOR EACH ROW
    EXECUTE FUNCTION notify_comment_like();

DROP TRIGGER IF EXISTS follows_notification_trigger ON follows;
CREATE TRIGGER follows_notification_trigger
    AFTER INSERT ON follows
    FOR EACH ROW
    EXECUTE FUNCTION notify_follow();

-- Добавляем RLS политики для новых функций
GRANT EXECUTE ON FUNCTION get_user_notifications TO authenticated;
GRANT EXECUTE ON FUNCTION get_unread_notifications_count TO authenticated;
GRANT EXECUTE ON FUNCTION mark_notifications_read TO authenticated;
GRANT EXECUTE ON FUNCTION create_notification TO authenticated;
