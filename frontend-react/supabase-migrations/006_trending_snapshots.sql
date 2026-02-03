-- Миграция: Предподсчёт трендов (вариант C)
-- Таблицы-снимки для трендовых статей и топ авторов по периодам (day/week/month/year).
-- Обновление: функция refresh_trending_snapshots(p_period). Вызов по расписанию (pg_cron)
-- или вручную. Без pg_cron — запускать вручную или через внешний cron / Edge Function.

-- =============================================================================
-- 1. Таблица снимка трендовых статей
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.trending_articles_snapshot (
  period TEXT NOT NULL CHECK (period IN ('day', 'week', 'month', 'year')),
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  rank INT NOT NULL,
  score NUMERIC(20, 4) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (period, rank)
);

CREATE INDEX IF NOT EXISTS idx_trending_articles_snapshot_period
  ON public.trending_articles_snapshot(period);
CREATE INDEX IF NOT EXISTS idx_trending_articles_snapshot_updated
  ON public.trending_articles_snapshot(updated_at);

COMMENT ON TABLE public.trending_articles_snapshot IS 'Предподсчитанный топ статей по engagement за период. Обновляется refresh_trending_snapshots.';

-- =============================================================================
-- 2. Таблица снимка топ авторов
-- =============================================================================
-- author_id тот же, что и articles.author_id (profiles.id)
CREATE TABLE IF NOT EXISTS public.trending_authors_snapshot (
  period TEXT NOT NULL CHECK (period IN ('day', 'week', 'month', 'year')),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rank INT NOT NULL,
  score NUMERIC(20, 4) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (period, rank)
);

CREATE INDEX IF NOT EXISTS idx_trending_authors_snapshot_period
  ON public.trending_authors_snapshot(period);
CREATE INDEX IF NOT EXISTS idx_trending_authors_snapshot_updated
  ON public.trending_authors_snapshot(updated_at);

COMMENT ON TABLE public.trending_authors_snapshot IS 'Предподсчитанный топ авторов по сумме engagement статей за период. Обновляется refresh_trending_snapshots.';

-- =============================================================================
-- 3. Функция обновления снимков
-- Формула: score = views + 2*(likes_count+dislikes_count) + 3*comments_count;
-- с time decay: score = base_score / power(1 + age_days, 0.2)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.refresh_trending_snapshots(p_period TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_since TIMESTAMPTZ;
  v_days INT;
  -- веса engagement (можно менять)
  w_views NUMERIC := 1;
  w_reactions NUMERIC := 2;
  w_comments NUMERIC := 3;
  decay_power NUMERIC := 0.2;
  max_articles INT := 100;
  max_authors INT := 50;
BEGIN
  IF p_period NOT IN ('day', 'week', 'month', 'year') THEN
    RAISE EXCEPTION 'Invalid period: %', p_period;
  END IF;

  v_days := CASE p_period
    WHEN 'day' THEN 1
    WHEN 'week' THEN 7
    WHEN 'month' THEN 30
    WHEN 'year' THEN 365
    ELSE 7
  END;
  v_since := now() - (v_days || ' days')::INTERVAL;

  -- Удаляем старый снимок статей за период
  DELETE FROM public.trending_articles_snapshot WHERE period = p_period;

  -- Заполняем снимок статей: топ статей за период с score (views + 2*reactions + 3*comments), с time decay
  WITH scored AS (
    SELECT
      a.id,
      ((
        (COALESCE(a.views, 0)::NUMERIC * w_views)
        + (COALESCE(a.likes_count, 0) + COALESCE(a.dislikes_count, 0))::NUMERIC * w_reactions
        + COALESCE(c.cnt, 0)::NUMERIC * w_comments
      ) / GREATEST(1, power(1 + EXTRACT(EPOCH FROM (now() - a.published_at)) / 86400, decay_power)))::NUMERIC(20,4) AS final_score
    FROM public.articles a
    LEFT JOIN (
      SELECT article_id, COUNT(*)::INT AS cnt
      FROM public.comments
      GROUP BY article_id
    ) c ON c.article_id = a.id
    WHERE a.published_at IS NOT NULL
      AND a.published_at >= v_since
  ),
  ranked AS (
    SELECT id, final_score, row_number() OVER (ORDER BY final_score DESC NULLS LAST)::INT AS rn
    FROM scored
  )
  INSERT INTO public.trending_articles_snapshot (period, article_id, rank, score, updated_at)
  SELECT p_period, ranked.id, ranked.rn, ranked.final_score, now()
  FROM ranked
  WHERE ranked.rn <= max_articles;

  -- Удаляем старый снимок авторов за период
  DELETE FROM public.trending_authors_snapshot WHERE period = p_period;

  -- Заполняем снимок авторов: сумма score по статьям автора за период (та же формула + decay)
  WITH author_scores AS (
    SELECT
      a.author_id,
      SUM((
        (COALESCE(a.views, 0)::NUMERIC * w_views)
        + (COALESCE(a.likes_count, 0) + COALESCE(a.dislikes_count, 0))::NUMERIC * w_reactions
        + COALESCE(c.cnt, 0)::NUMERIC * w_comments
      ) / GREATEST(1, power(1 + EXTRACT(EPOCH FROM (now() - a.published_at)) / 86400, decay_power)))::NUMERIC(20,4) AS total_score
    FROM public.articles a
    LEFT JOIN (
      SELECT article_id, COUNT(*)::INT AS cnt
      FROM public.comments
      GROUP BY article_id
    ) c ON c.article_id = a.id
    WHERE a.published_at IS NOT NULL
      AND a.published_at >= v_since
      AND a.author_id IS NOT NULL
    GROUP BY a.author_id
  ),
  author_ranked AS (
    SELECT author_id, total_score, row_number() OVER (ORDER BY total_score DESC NULLS LAST)::INT AS rn
    FROM author_scores
  )
  INSERT INTO public.trending_authors_snapshot (period, author_id, rank, score, updated_at)
  SELECT p_period, author_ranked.author_id, author_ranked.rn, author_ranked.total_score, now()
  FROM author_ranked
  WHERE author_ranked.rn <= max_authors;
END;
$$;

COMMENT ON FUNCTION public.refresh_trending_snapshots(TEXT) IS
  'Обновляет снимки трендовых статей и топ авторов за указанный период (day/week/month/year). Вызывать по расписанию или вручную.';

-- Опционально: однократный вызов для всех периодов после деплоя (раскомментировать при необходимости):
-- SELECT public.refresh_trending_snapshots('day');
-- SELECT public.refresh_trending_snapshots('week');
-- SELECT public.refresh_trending_snapshots('month');
-- SELECT public.refresh_trending_snapshots('year');
