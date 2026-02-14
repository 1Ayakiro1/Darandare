-- Миграция: Создание таблиц для комментариев, реакций и закладок для articles_v2

-- ============================================================================
-- Таблица комментариев для articles_v2
-- ============================================================================

CREATE TABLE IF NOT EXISTS article_v2_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles_v2(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES article_v2_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  likes_count INTEGER DEFAULT 0,
  dislikes_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT article_v2_comments_content_length CHECK (char_length(content) <= 2000)
);

-- Индексы для комментариев
CREATE INDEX IF NOT EXISTS idx_article_v2_comments_article_id ON article_v2_comments(article_id);
CREATE INDEX IF NOT EXISTS idx_article_v2_comments_author_id ON article_v2_comments(author_id);
CREATE INDEX IF NOT EXISTS idx_article_v2_comments_parent_id ON article_v2_comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_article_v2_comments_created_at ON article_v2_comments(created_at DESC);

-- RLS для комментариев
ALTER TABLE article_v2_comments ENABLE ROW LEVEL SECURITY;

-- Все могут читать не удаленные комментарии
CREATE POLICY "Anyone can view non-deleted comments_v2" ON article_v2_comments
  FOR SELECT
  USING (deleted_at IS NULL);

-- Авторизованные пользователи могут создавать комментарии
CREATE POLICY "Authenticated users can create comments_v2" ON article_v2_comments
  FOR INSERT
  WITH CHECK (auth.uid() = author_id);

-- Только автор может обновлять свои комментарии
CREATE POLICY "Users can update own comments_v2" ON article_v2_comments
  FOR UPDATE
  USING (auth.uid() = author_id);

-- Только автор может удалять свои комментарии (soft delete)
CREATE POLICY "Users can delete own comments_v2" ON article_v2_comments
  FOR DELETE
  USING (auth.uid() = author_id);

-- Триггер для обновления updated_at
CREATE OR REPLACE FUNCTION update_article_v2_comments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_article_v2_comments_updated_at_trigger
  BEFORE UPDATE ON article_v2_comments
  FOR EACH ROW
  EXECUTE FUNCTION update_article_v2_comments_updated_at();

-- ============================================================================
-- Таблица реакций на комментарии
-- ============================================================================

CREATE TABLE IF NOT EXISTS article_v2_comment_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES article_v2_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'dislike')),
  created_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(comment_id, user_id)
);

-- Индексы для реакций на комментарии
CREATE INDEX IF NOT EXISTS idx_article_v2_comment_reactions_comment_id ON article_v2_comment_reactions(comment_id);
CREATE INDEX IF NOT EXISTS idx_article_v2_comment_reactions_user_id ON article_v2_comment_reactions(user_id);

-- RLS для реакций на комментарии
ALTER TABLE article_v2_comment_reactions ENABLE ROW LEVEL SECURITY;

-- Все могут видеть реакции
CREATE POLICY "Anyone can view comment reactions_v2" ON article_v2_comment_reactions
  FOR SELECT
  USING (true);

-- Авторизованные пользователи могут добавлять реакции
CREATE POLICY "Authenticated users can add comment reactions_v2" ON article_v2_comment_reactions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Пользователи могут удалять свои реакции
CREATE POLICY "Users can delete own comment reactions_v2" ON article_v2_comment_reactions
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- Таблица реакций на статьи
-- ============================================================================

CREATE TABLE IF NOT EXISTS article_v2_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles_v2(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'dislike')),
  created_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(article_id, user_id)
);

-- Индексы для реакций на статьи
CREATE INDEX IF NOT EXISTS idx_article_v2_reactions_article_id ON article_v2_reactions(article_id);
CREATE INDEX IF NOT EXISTS idx_article_v2_reactions_user_id ON article_v2_reactions(user_id);

-- RLS для реакций на статьи
ALTER TABLE article_v2_reactions ENABLE ROW LEVEL SECURITY;

-- Все могут видеть реакции
CREATE POLICY "Anyone can view article reactions_v2" ON article_v2_reactions
  FOR SELECT
  USING (true);

-- Авторизованные пользователи могут добавлять реакции
CREATE POLICY "Authenticated users can add article reactions_v2" ON article_v2_reactions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Пользователи могут обновлять свои реакции
CREATE POLICY "Users can update own article reactions_v2" ON article_v2_reactions
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Пользователи могут удалять свои реакции
CREATE POLICY "Users can delete own article reactions_v2" ON article_v2_reactions
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- Таблица закладок для статей
-- ============================================================================

CREATE TABLE IF NOT EXISTS article_v2_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles_v2(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(article_id, user_id)
);

-- Индексы для закладок
CREATE INDEX IF NOT EXISTS idx_article_v2_bookmarks_article_id ON article_v2_bookmarks(article_id);
CREATE INDEX IF NOT EXISTS idx_article_v2_bookmarks_user_id ON article_v2_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_article_v2_bookmarks_created_at ON article_v2_bookmarks(created_at DESC);

-- RLS для закладок
ALTER TABLE article_v2_bookmarks ENABLE ROW LEVEL SECURITY;

-- Пользователи могут видеть только свои закладки
CREATE POLICY "Users can view own bookmarks_v2" ON article_v2_bookmarks
  FOR SELECT
  USING (auth.uid() = user_id);

-- Авторизованные пользователи могут добавлять закладки
CREATE POLICY "Authenticated users can add bookmarks_v2" ON article_v2_bookmarks
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Пользователи могут удалять свои закладки
CREATE POLICY "Users can delete own bookmarks_v2" ON article_v2_bookmarks
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- Функции для обновления счетчиков
-- ============================================================================

-- Функция для обновления счетчика лайков/дизлайков статьи
CREATE OR REPLACE FUNCTION update_article_v2_reactions_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.reaction_type = 'like' THEN
      UPDATE articles_v2 SET likes_count = likes_count + 1 WHERE id = NEW.article_id;
    ELSIF NEW.reaction_type = 'dislike' THEN
      UPDATE articles_v2 SET dislikes_count = dislikes_count + 1 WHERE id = NEW.article_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.reaction_type = 'like' AND NEW.reaction_type = 'dislike' THEN
      UPDATE articles_v2 SET likes_count = likes_count - 1, dislikes_count = dislikes_count + 1 WHERE id = NEW.article_id;
    ELSIF OLD.reaction_type = 'dislike' AND NEW.reaction_type = 'like' THEN
      UPDATE articles_v2 SET dislikes_count = dislikes_count - 1, likes_count = likes_count + 1 WHERE id = NEW.article_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.reaction_type = 'like' THEN
      UPDATE articles_v2 SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.article_id;
    ELSIF OLD.reaction_type = 'dislike' THEN
      UPDATE articles_v2 SET dislikes_count = GREATEST(0, dislikes_count - 1) WHERE id = OLD.article_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER article_v2_reactions_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON article_v2_reactions
  FOR EACH ROW
  EXECUTE FUNCTION update_article_v2_reactions_count();

-- Функция для обновления счетчика лайков/дизлайков комментария
CREATE OR REPLACE FUNCTION update_article_v2_comment_reactions_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.reaction_type = 'like' THEN
      UPDATE article_v2_comments SET likes_count = likes_count + 1 WHERE id = NEW.comment_id;
    ELSIF NEW.reaction_type = 'dislike' THEN
      UPDATE article_v2_comments SET dislikes_count = dislikes_count + 1 WHERE id = NEW.comment_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.reaction_type = 'like' AND NEW.reaction_type = 'dislike' THEN
      UPDATE article_v2_comments SET likes_count = likes_count - 1, dislikes_count = dislikes_count + 1 WHERE id = NEW.comment_id;
    ELSIF OLD.reaction_type = 'dislike' AND NEW.reaction_type = 'like' THEN
      UPDATE article_v2_comments SET dislikes_count = dislikes_count - 1, likes_count = likes_count + 1 WHERE id = NEW.comment_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.reaction_type = 'like' THEN
      UPDATE article_v2_comments SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.comment_id;
    ELSIF OLD.reaction_type = 'dislike' THEN
      UPDATE article_v2_comments SET dislikes_count = GREATEST(0, dislikes_count - 1) WHERE id = OLD.comment_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER article_v2_comment_reactions_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON article_v2_comment_reactions
  FOR EACH ROW
  EXECUTE FUNCTION update_article_v2_comment_reactions_count();

-- ============================================================================
-- Комментарии к таблицам
-- ============================================================================

COMMENT ON TABLE article_v2_comments IS 'Комментарии к статьям BlockNote (v2)';
COMMENT ON TABLE article_v2_comment_reactions IS 'Реакции на комментарии к статьям v2';
COMMENT ON TABLE article_v2_reactions IS 'Реакции (лайки/дизлайки) на статьи v2';
COMMENT ON TABLE article_v2_bookmarks IS 'Закладки пользователей для статей v2';
