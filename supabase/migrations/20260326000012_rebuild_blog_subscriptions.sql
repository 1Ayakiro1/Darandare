-- ==============================================================================
-- COMPLETE REBUILD OF BLOG SUBSCRIPTIONS
-- ==============================================================================

-- 1. Полностью удаляем старую таблицу подписок (CASCADE удалит и все зависшие политики/триггеры)
DROP TABLE IF EXISTS public.blog_subscriptions CASCADE;

-- Удаляем старые функции, чтобы не было конфликтов
DROP FUNCTION IF EXISTS public.sync_blog_subscribers_count() CASCADE;
DROP FUNCTION IF EXISTS public.check_blog_subscription_not_banned() CASCADE;

-- 2. Создаем таблицу с нуля, с правильными связями (FK)
CREATE TABLE public.blog_subscriptions (
    blog_id UUID NOT NULL REFERENCES public.blogs(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (blog_id, user_id)
);

-- Создаем индексы для быстрого поиска
CREATE INDEX idx_blog_subscriptions_blog_id ON public.blog_subscriptions(blog_id);
CREATE INDEX idx_blog_subscriptions_user_id ON public.blog_subscriptions(user_id);

-- 3. Включаем защиту строк (RLS)
ALTER TABLE public.blog_subscriptions ENABLE ROW LEVEL SECURITY;

-- 4. Чистые и понятные RLS политики
-- Чтение: разрешаем всем читать (нужно для корректного отображения кнопок и счетчиков)
CREATE POLICY "Anyone can read blog_subscriptions"
    ON public.blog_subscriptions FOR SELECT
    USING (true);

-- Добавление: пользователь может подписать только себя
CREATE POLICY "Users can insert own subscription"
    ON public.blog_subscriptions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Удаление: пользователь может отписать только себя
CREATE POLICY "Users can delete own subscription"
    ON public.blog_subscriptions FOR DELETE
    USING (auth.uid() = user_id);

-- 5. Надежный триггер синхронизации счетчика
CREATE OR REPLACE FUNCTION public.sync_blog_subscribers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_blog_id uuid;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_blog_id := OLD.blog_id;
    ELSE
        v_blog_id := NEW.blog_id;
    END IF;

    -- Надежный пересчет (COUNT всегда вернет актуальное значение)
    UPDATE public.blogs 
    SET subscribers_count = (
        SELECT count(*) FROM public.blog_subscriptions WHERE blog_id = v_blog_id
    )
    WHERE id = v_blog_id;

    RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_sync_blog_subscribers_count
    AFTER INSERT OR DELETE ON public.blog_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_blog_subscribers_count();

-- 6. Триггер проверки на бан (чтобы забаненный не мог подписаться)
CREATE OR REPLACE FUNCTION public.check_blog_subscription_not_banned()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.blog_bans 
        WHERE blog_id = NEW.blog_id 
        AND user_id = NEW.user_id 
        AND (expires_at IS NULL OR expires_at > NOW())
    ) THEN
        RAISE EXCEPTION 'You cannot subscribe to this blog because you are banned.';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_blog_subscriptions_check_banned
    BEFORE INSERT ON public.blog_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.check_blog_subscription_not_banned();

-- 7. Принудительно обновляем кэш API Supabase
NOTIFY pgrst, 'reload schema';