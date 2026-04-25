-- Таблица для дедупликации просмотров (1 просмотр на пользователя в час для каждой статьи)
CREATE TABLE IF NOT EXISTS public.article_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Индекс для быстрого поиска просмотров
CREATE INDEX IF NOT EXISTS idx_article_views_article_user ON public.article_views (article_id, user_id);
CREATE INDEX IF NOT EXISTS idx_article_views_created_at ON public.article_views (created_at);

-- RLS: любой может вставлять (для неавторизованных), читать только свои
ALTER TABLE public.article_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY article_views_insert_policy ON public.article_views
  FOR INSERT WITH CHECK (true);

CREATE POLICY article_views_select_policy ON public.article_views
  FOR SELECT USING (user_id = auth.uid());

-- Удаляем старую версию функции с text параметром (если была)
DROP FUNCTION IF EXISTS public.increment_article_views(UUID, TEXT);

-- RPC функция для инкремента просмотров с UUID
-- Возвращает JSON с актуальным количеством просмотров из БД
CREATE OR REPLACE FUNCTION public.increment_article_views(
  p_article_id UUID,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INT;
  v_current_views BIGINT;
BEGIN
  -- Проверяем, не просматривал ли этот пользователь статью за последний час
  IF p_user_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_count
    FROM public.article_views
    WHERE article_id = p_article_id
      AND user_id = p_user_id
      AND created_at > now() - INTERVAL '1 hour';
    
    IF v_count > 0 THEN
      -- Дубликат — не инкрементим, но возвращаем текущее значение
      SELECT COALESCE(views, 0) INTO v_current_views
      FROM public.articles WHERE id = p_article_id;
      
      RETURN json_build_object(
        'success', FALSE,
        'views', v_current_views,
        'article_id', p_article_id,
        'message', 'View already counted within the last hour'
      );
    END IF;
  END IF;

  -- Записываем просмотр
  INSERT INTO public.article_views (article_id, user_id)
  VALUES (p_article_id, p_user_id);

  -- Инкрементим счётчик в articles
  UPDATE public.articles
  SET views = COALESCE(views, 0) + 1
  WHERE id = p_article_id;

  -- Получаем актуальное значение после инкремента
  SELECT COALESCE(views, 0) INTO v_current_views
  FROM public.articles WHERE id = p_article_id;

  RETURN json_build_object(
    'success', TRUE,
    'views', v_current_views,
    'article_id', p_article_id,
    'message', 'Views incremented successfully'
  );
END;
$$;
