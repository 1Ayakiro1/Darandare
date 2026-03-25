-- Миграция: Добавление настроек приватности и состояний для блогов

-- Добавляем поля в таблицу blogs для управления приватностью и состояниями
ALTER TABLE blogs 
ADD COLUMN IF NOT EXISTS hide_users BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS hide_administration BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS allow_comments BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS allow_subscriptions BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS require_approval_to_join BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS show_subscribers_count BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS show_members_list BOOLEAN DEFAULT TRUE;

-- Добавляем индексы для новых полей для оптимизации запросов
CREATE INDEX IF NOT EXISTS idx_blogs_hide_users ON blogs(hide_users);
CREATE INDEX IF NOT EXISTS idx_blogs_hide_administration ON blogs(hide_administration);
CREATE INDEX IF NOT EXISTS idx_blogs_allow_comments ON blogs(allow_comments);
CREATE INDEX IF NOT EXISTS idx_blogs_allow_subscriptions ON blogs(allow_subscriptions);
CREATE INDEX IF NOT EXISTS idx_blogs_is_private ON blogs(is_private);
CREATE INDEX IF NOT EXISTS idx_blogs_require_approval_to_join ON blogs(require_approval_to_join);
CREATE INDEX IF NOT EXISTS idx_blogs_show_subscribers_count ON blogs(show_subscribers_count);
CREATE INDEX IF NOT EXISTS idx_blogs_show_members_list ON blogs(show_members_list);

-- Обновляем политику RLS для blogs, чтобы включить новые поля в выборку
-- (существующие политики уже разрешают чтение всех полей)

-- Комментарии к новым полям
COMMENT ON COLUMN blogs.hide_users IS 'Скрывать список пользователей блога';
COMMENT ON COLUMN blogs.hide_administration IS 'Скрывать список администрации блога';
COMMENT ON COLUMN blogs.allow_comments IS 'Разрешить комментарии в блоге';
COMMENT ON COLUMN blogs.allow_subscriptions IS 'Разрешить подписки на блог';
COMMENT ON COLUMN blogs.is_private IS 'Приватный блог (только по приглашениям)';
COMMENT ON COLUMN blogs.require_approval_to_join IS 'Требовать одобрение для вступления в блог';
COMMENT ON COLUMN blogs.show_subscribers_count IS 'Показывать количество подписчиков';
COMMENT ON COLUMN blogs.show_members_list IS 'Показывать список участников блога';

-- Создаем функцию для обновления настроек приватности блога
CREATE OR REPLACE FUNCTION update_blog_privacy_settings(
    p_blog_id UUID,
    p_hide_users BOOLEAN DEFAULT NULL,
    p_hide_administration BOOLEAN DEFAULT NULL,
    p_allow_comments BOOLEAN DEFAULT NULL,
    p_allow_subscriptions BOOLEAN DEFAULT NULL,
    p_is_private BOOLEAN DEFAULT NULL,
    p_require_approval_to_join BOOLEAN DEFAULT NULL,
    p_show_subscribers_count BOOLEAN DEFAULT NULL,
    p_show_members_list BOOLEAN DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    blog_owner_id UUID;
BEGIN
    -- Получаем владельца блога
    SELECT owner_id INTO blog_owner_id 
    FROM blogs 
    WHERE id = p_blog_id;
    
    -- Проверяем, что блог существует
    IF blog_owner_id IS NULL THEN
        RAISE EXCEPTION 'Blog not found';
    END IF;
    
    -- Проверяем, что текущий пользователь является владельцем блога
    IF blog_owner_id != auth.uid() AND NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    ) THEN
        RAISE EXCEPTION 'Access denied: only blog owner or admin can update privacy settings';
    END IF;
    
    -- Обновляем только переданные поля
    UPDATE blogs SET
        hide_users = COALESCE(p_hide_users, hide_users),
        hide_administration = COALESCE(p_hide_administration, hide_administration),
        allow_comments = COALESCE(p_allow_comments, allow_comments),
        allow_subscriptions = COALESCE(p_allow_subscriptions, allow_subscriptions),
        is_private = COALESCE(p_is_private, is_private),
        require_approval_to_join = COALESCE(p_require_approval_to_join, require_approval_to_join),
        show_subscribers_count = COALESCE(p_show_subscribers_count, show_subscribers_count),
        show_members_list = COALESCE(p_show_members_list, show_members_list),
        updated_at = NOW()
    WHERE id = p_blog_id;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Создаем RLS политику для вызова функции обновления настроек приватности
CREATE POLICY "Blog owners can update privacy settings" ON blogs
    FOR UPDATE
    USING (owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    ));
