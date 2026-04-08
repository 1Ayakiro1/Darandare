-- ==============================================================================
-- БОЛЬШАЯ ОЧИСТКА БАЗЫ ДАННЫХ ОТ РУДИМЕНТАРНЫХ ЭЛЕМЕНТОВ
-- ==============================================================================
-- ВАЖНО: Перед выполнением этой миграции обязательно:
-- 1. Сделайте бэкап базы данных
-- 2. Выполните в период низкой нагрузки (например, ночью)
-- 3. Убедитесь, что фронтенд не использует поля avatar/avatar_url напрямую
-- 4. Протестируйте на копии базы данных в первую очередь
--
-- Эта миграция удаляет все ненужные таблицы, столбцы, функции и триггеры,
-- которые остались после рефакторингов и тестирований.
--
-- Потенциальные риски:
-- - Удаление колонок avatar/avatar_url может сломать фронтенд
-- - UPDATE операций на больших таблицах могут быть медленными
-- - Временные блокировки таблиц во время выполнения

-- ============================================================================
-- 1. УДАЛЕНИЕ ТЕСТОВЫХ МИГРАЦИЙ И ВОССТАНОВЛЕНИЕ НОРМАЛЬНОЙ РАБОТЫ
-- ============================================================================

-- Восстанавливаем RLS для blog_subscriptions (был отключен для тестов)
ALTER TABLE public.blog_subscriptions ENABLE ROW LEVEL SECURITY;

-- Удаляем тестовые политики, если они остались
DROP POLICY IF EXISTS "allow_all_blog_subscriptions" ON public.blog_subscriptions;

-- Восстанавливаем правильные политики для blog_subscriptions
DROP POLICY IF EXISTS "Anyone can read blog_subscriptions" ON public.blog_subscriptions;
DROP POLICY IF EXISTS "Users can manage own subscriptions" ON public.blog_subscriptions;
DROP POLICY IF EXISTS "Users can insert own subscription" ON public.blog_subscriptions;
DROP POLICY IF EXISTS "Users can delete own subscription" ON public.blog_subscriptions;

-- Создаем правильные политики
CREATE POLICY "Anyone can read blog_subscriptions"
    ON public.blog_subscriptions FOR SELECT
    USING (true);

CREATE POLICY "Users can insert own subscription"
    ON public.blog_subscriptions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own subscription"
    ON public.blog_subscriptions FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================================
-- 2. ОЧИСТКА ОТ УСТАРЕВШИХ ФУНКЦИЙ И ТРИГГЕРОВ
-- ============================================================================

-- Удаляем все оставшиеся channel_* функции (могли остаться после переименования)
DROP FUNCTION IF EXISTS public.notify_channel_subscribers_new_post() CASCADE;
DROP FUNCTION IF EXISTS public.check_channel_subscription_not_banned() CASCADE;
DROP FUNCTION IF EXISTS public.sync_channel_subscribers_count() CASCADE;
DROP FUNCTION IF EXISTS public.check_channel_hubs_max_3() CASCADE;
DROP FUNCTION IF EXISTS public.is_channel_owner_or_editor(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS public.is_banned_in_channel(uuid, uuid) CASCADE;

-- Удаляем channel_* триггеры (если они остались на старых таблицах)
DROP TRIGGER IF EXISTS trg_notify_channel_new_post ON public.posts;
-- Триггеры на channel_subscriptions уже должны быть удалены вместе с таблицей,
-- но проверяем на случай если они остались
DROP TRIGGER IF EXISTS trg_sync_channel_subscribers_count ON public.blog_subscriptions;
DROP TRIGGER IF EXISTS trg_channel_subscriptions_check_banned ON public.blog_subscriptions;
DROP TRIGGER IF EXISTS trg_channel_hubs_max_3 ON public.blog_hubs;

-- Удаляем тестовые триггеры
DROP TRIGGER IF EXISTS trg_notify_blog_new_post ON public.posts;
DROP FUNCTION IF EXISTS public.notify_blog_subscribers_new_post() CASCADE;

-- ============================================================================
-- 3. ОЧИСТКА ТАБЛИЦЫ PROFILES ОТ ЛИШНИХ СТОЛБЦОВ (оставляем avatar_url)
-- ============================================================================

-- Удаляем поле avatar, оставляем avatar_url (используется в фронтенде)
DO $$
BEGIN
    -- Проверяем profiles
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'avatar'
    ) THEN
        -- Копируем данные из avatar в avatar_url если нужно
        UPDATE public.profiles 
        SET avatar_url = avatar 
        WHERE (avatar_url IS NULL OR avatar_url = '') AND avatar IS NOT NULL;
        
        ALTER TABLE public.profiles DROP COLUMN avatar;
        RAISE NOTICE 'Удалено поле avatar из таблицы profiles';
    END IF;
    
    -- Проверяем realm_profiles (здесь нет avatar_url, просто удаляем avatar)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'realm_profiles' AND column_name = 'avatar'
    ) THEN
        -- В realm_profiles нет поля avatar_url, просто удаляем avatar
        ALTER TABLE public.realm_profiles DROP COLUMN avatar;
        RAISE NOTICE 'Удалено поле avatar из таблицы realm_profiles';
    END IF;
    
    -- Проверяем blogs
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'blogs' AND column_name = 'avatar'
    ) THEN
        UPDATE public.blogs 
        SET avatar_url = avatar 
        WHERE (avatar_url IS NULL OR avatar_url = '') AND avatar IS NOT NULL;
        
        ALTER TABLE public.blogs DROP COLUMN avatar;
        RAISE NOTICE 'Удалено поле avatar из таблицы blogs';
    END IF;
END $$;

-- ============================================================================
-- 4. ОЧИСТКА ОТ ДУБЛИРУЮЩИХСЯ ИНДЕКСОВ
-- ============================================================================

-- Удаляем дублирующиеся индексы, если они есть
DROP INDEX IF EXISTS public.idx_profiles_username;
DROP INDEX IF EXISTS public.idx_realm_profiles_username;

-- Создаем оптимальные индексы
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_realm_profiles_username ON public.realm_profiles(username);
CREATE INDEX IF NOT EXISTS idx_realm_profiles_realm_username ON public.realm_profiles(realm_id, username);


-- ============================================================================
-- 6. ОЧИСТКА ОТ УСТАРЕВШИХ ОГРАНИЧЕНИЙ И ПОЛИТИК
-- ============================================================================

-- Удаляем старые политики для posts, которые могли остаться от каналов
DROP POLICY IF EXISTS "Channel owner or editor can insert posts" ON public.posts;
DROP POLICY IF EXISTS "Channel owner or editor can update posts" ON public.posts;
DROP POLICY IF EXISTS "Channel owner or editor can delete posts" ON public.posts;

-- Удаляем старые политики для post_comments
DROP POLICY IF EXISTS "Author or channel owner/editor can update post_comment" ON public.post_comments;
DROP POLICY IF EXISTS "Author or channel owner/editor can delete post_comment" ON public.post_comments;

-- ============================================================================
-- 7. ОПТИМИЗАЦИЯ ТАБЛИЦЫ BLOG_USERS
-- ============================================================================

-- Удаляем дублирующиеся роли и оставляем только нужные
DO $$
BEGIN
    -- Проверяем, есть ли устаревшие роли
    IF EXISTS (
        SELECT 1 FROM public.blog_users 
        WHERE role NOT IN ('owner', 'admin', 'member', 'editor', 'moderator')
    ) THEN
        UPDATE public.blog_users 
        SET role = 'member' 
        WHERE role NOT IN ('owner', 'admin', 'member', 'editor', 'moderator');
    END IF;
END $$;

-- Обновляем ограничение для role
ALTER TABLE public.blog_users DROP CONSTRAINT IF EXISTS blog_users_role_check;
ALTER TABLE public.blog_users ADD CONSTRAINT blog_users_role_check 
CHECK (role IN ('owner', 'admin', 'member', 'editor', 'moderator'));

-- ============================================================================
-- 8. ОЧИСТКА ОТ УСТАРЕВШИХ ТИПОВ ДАННЫХ
-- ============================================================================

-- Удаляем устаревшие типы, если они есть
DROP TYPE IF EXISTS public.collection_member_role CASCADE;
DROP TYPE IF EXISTS public.channel_member_role CASCADE;

-- ============================================================================
-- 9. ОЧИСТКА ФУНКЦИЙ СВЯЗАННЫХ С COLLECTIONS
-- ============================================================================

-- Удаляем все функции связанные с collections (уже удалены в 014 миграции)
DROP FUNCTION IF EXISTS public.user_is_collection_member(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.collection_join_by_token(TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.toggle_collection_like(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.toggle_collection_save(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.collections_after_insert_add_owner() CASCADE;
DROP FUNCTION IF EXISTS public.collection_saves_count_sync() CASCADE;
DROP FUNCTION IF EXISTS public.collection_likes_count_sync() CASCADE;
DROP FUNCTION IF EXISTS public.collections_updated_at() CASCADE;

-- ============================================================================
-- 10. ОПТИМИЗАЦИЯ СЧЕТЧИКОВ И ТРИГГЕРОВ
-- ============================================================================

-- Пересоздаем оптимальный триггер для blog_subscribers_count
DROP TRIGGER IF EXISTS trg_sync_blog_subscribers_count ON public.blog_subscriptions;
DROP FUNCTION IF EXISTS public.sync_blog_subscribers_count() CASCADE;

CREATE OR REPLACE FUNCTION public.sync_blog_subscribers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        UPDATE public.blogs
        SET subscribers_count = (
            SELECT count(*)::bigint FROM public.blog_subscriptions WHERE blog_id = OLD.blog_id
        )
        WHERE id = OLD.blog_id;
        RETURN OLD;
    ELSE
        UPDATE public.blogs
        SET subscribers_count = (
            SELECT count(*)::bigint FROM public.blog_subscriptions WHERE blog_id = NEW.blog_id
        )
        WHERE id = NEW.blog_id;
        RETURN NEW;
    END IF;
END;
$$;

CREATE TRIGGER trg_sync_blog_subscribers_count
    AFTER INSERT OR DELETE ON public.blog_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_blog_subscribers_count();

-- ============================================================================
-- 11. ПРОВЕРКА И ВОССТАНОВЛЕНИЕ ЦЕЛОСТНОСТИ ДАННЫХ
-- ============================================================================

-- Обновляем счетчики подписчиков для всех блогов (пакетная обработка для безопасности)
DO $$
DECLARE
    batch_size INT := 1000;
    offset_val INT := 0;
    total_count INT;
    processed_count INT := 0;
BEGIN
    -- Получаем общее количество блогов
    SELECT count(*) INTO total_count FROM public.blogs;
    
    -- Обрабатываем пачками по 1000 записей
    WHILE offset_val < total_count LOOP
        UPDATE public.blogs b
        SET subscribers_count = COALESCE((
            SELECT count(*)::bigint FROM public.blog_subscriptions bs WHERE bs.blog_id = b.id
        ), 0)
        WHERE b.id IN (
            SELECT id FROM public.blogs 
            ORDER BY id 
            LIMIT batch_size 
            OFFSET offset_val
        );
        
        GET DIAGNOSTICS processed_count = ROW_COUNT;
        offset_val := offset_val + batch_size;
        
        -- Небольшая пауза между пачками для снижения нагрузки
        PERFORM pg_sleep(0.1);
    END LOOP;
END $$;

-- Удаляем orphaned записи в blog_hubs (если blogs были удалены) - безопасно с проверкой
DO $$
BEGIN
    -- Проверяем наличие orphaned записей перед удалением
    IF EXISTS (SELECT 1 FROM public.blog_hubs bh WHERE NOT EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = bh.blog_id)) THEN
        DELETE FROM public.blog_hubs 
        WHERE blog_id NOT IN (SELECT id FROM public.blogs);
    END IF;
END $$;

-- Удаляем orphaned записи в blog_users (если blogs были удалены) - безопасно с проверкой
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.blog_users bu WHERE NOT EXISTS (SELECT 1 FROM public.blogs b WHERE b.id = bu.blog_id)) THEN
        DELETE FROM public.blog_users 
        WHERE blog_id NOT IN (SELECT id FROM public.blogs);
    END IF;
END $$;

-- ============================================================================
-- 12. ОЧИСТКА СТАТистики И ОБНОВЛЕНИЕ МЕТАДАННЫХ
-- ============================================================================

-- Обновляем статистику таблиц для оптимизации запросов
ANALYZE public.profiles;
ANALYZE public.realm_profiles;
ANALYZE public.blogs;
ANALYZE public.blog_users;
ANALYZE public.blog_subscriptions;
ANALYZE public.posts;
ANALYZE public.post_comments;

-- Обновляем кэш PostgREST
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- 13. ДОБАВЛЕНИЕ КОММЕНТАРИЕВ ДЛЯ ДОКУМЕНТАЦИИ
-- ============================================================================

COMMENT ON SCHEMA public IS 'База данных очищена от рудиментарных элементов - Collections, Channels, тестовые миграции и неиспользуемые поля удалены';

COMMENT ON TABLE public.profiles IS 'Профили пользователей. Поле avatar удалено, используется только avatar_url';
COMMENT ON TABLE public.realm_profiles IS 'Профили пользователей в рамках realms. Nickname удален, используется только username';
COMMENT ON TABLE public.blogs IS 'Блоги (бывшие channels). Оптимизированная структура';
COMMENT ON TABLE public.blog_users IS 'Участники блогов с ролями. Устаревшие роли очищены';

-- ============================================================================
-- ЗАВЕРШЕНИЕ МИГРАЦИИ
-- ============================================================================

-- Проверочные запросы для верификации (можно выполнить после миграции)
/*
-- Проверить отсутствие nickname полей
SELECT column_name FROM information_schema.columns WHERE table_name IN ('profiles', 'realm_profiles') AND column_name = 'nickname';

-- Проверить отсутствие avatar полей (должен быть только avatar_url)
SELECT column_name FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'avatar';

-- Проверить корректность счетчиков
SELECT id, name, subscribers_count FROM public.blogs ORDER BY subscribers_count DESC LIMIT 5;

-- Проверить отсутствие orphaned записей
SELECT 'blog_hubs orphaned' as check_name, count(*) as count FROM public.blog_hubs WHERE blog_id NOT IN (SELECT id FROM public.blogs)
UNION ALL
SELECT 'blog_users orphaned', count(*) FROM public.blog_users WHERE blog_id NOT IN (SELECT id FROM public.blogs);
*/

-- Миграция успешно завершена!
-- База данных очищена от рудиментарных элементов и оптимизирована.
