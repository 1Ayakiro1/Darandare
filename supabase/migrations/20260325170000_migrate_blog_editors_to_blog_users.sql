-- Миграция: Объединение blog_editors в blog_users с ролями
-- Удаляем таблицу blog_editors и переносим всех в blog_users с ролями

-- Сначала создаем таблицу blog_users, если ее нет
CREATE TABLE IF NOT EXISTS blog_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'editor')),
  added_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Уникальность: один пользователь может быть только один раз в блоге
  UNIQUE(blog_id, user_id)
);

-- Добавляем колонку added_by, если она не существует
ALTER TABLE blog_users 
ADD COLUMN IF NOT EXISTS added_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- Индексы для оптимизации
CREATE INDEX IF NOT EXISTS idx_blog_users_blog_id ON blog_users(blog_id);
CREATE INDEX IF NOT EXISTS idx_blog_users_user_id ON blog_users(user_id);
CREATE INDEX IF NOT EXISTS idx_blog_users_role ON blog_users(role);
CREATE INDEX IF NOT EXISTS idx_blog_users_created_at ON blog_users(created_at DESC);

-- Включаем RLS
ALTER TABLE blog_users ENABLE ROW LEVEL SECURITY;

-- Политики безопасности для blog_users
-- Все могут видеть участников блога
CREATE POLICY "Anyone can view blog users" ON blog_users
  FOR SELECT
  USING (true);

-- Только владелец блога или админ могут добавлять/удалять участников
CREATE POLICY "Blog owners and admins can manage blog users" ON blog_users
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM blogs 
      WHERE blogs.id = blog_users.blog_id 
      AND blogs.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Миграция данных из blog_editors в blog_users
INSERT INTO blog_users (blog_id, user_id, role, added_by, created_at)
SELECT 
  blog_id,
  user_id,
  'admin' as role, -- Все редакторы становятся админами
  added_by,
  created_at
FROM blog_editors
ON CONFLICT (blog_id, user_id) DO NOTHING;

-- Добавляем владельцев блогов в blog_users с ролью owner
INSERT INTO blog_users (blog_id, user_id, role, added_by, created_at)
SELECT 
  id as blog_id,
  owner_id as user_id,
  'owner' as role,
  owner_id as added_by, -- Владелец добавлен сам собой
  created_at
FROM blogs
ON CONFLICT (blog_id, user_id) DO NOTHING;

-- Удаляем старую таблицу blog_editors
DROP TABLE IF EXISTS blog_editors CASCADE;

-- Обновляем функции API для работы с новой таблицей
-- Обновляем getBlogEditors для работы с blog_users
CREATE OR REPLACE FUNCTION get_blog_editors(p_blog_id UUID)
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  nickname TEXT,
  avatar_url TEXT,
  added_by UUID,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id as user_id,
    u.username,
    u.nickname,
    u.avatar_url,
    bu.added_by,
    bu.created_at
  FROM blog_users bu
  JOIN profiles u ON bu.user_id = u.id
  WHERE bu.blog_id = p_blog_id 
    AND bu.role IN ('admin', 'owner')
  ORDER BY bu.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Обновляем addBlogEditor для работы с blog_users
CREATE OR REPLACE FUNCTION add_blog_editor(p_blog_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_blog_owner_id UUID;
BEGIN
  -- Получаем владельца блога
  SELECT owner_id INTO v_blog_owner_id 
  FROM blogs 
  WHERE id = p_blog_id;
  
  -- Проверяем права
  IF v_blog_owner_id != auth.uid() AND NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Access denied: only blog owner or admin can add editors';
  END IF;
  
  -- Добавляем пользователя как админа
  INSERT INTO blog_users (blog_id, user_id, role, added_by)
  VALUES (p_blog_id, p_user_id, 'admin', auth.uid())
  ON CONFLICT (blog_id, user_id) DO NOTHING;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Обновляем removeBlogEditor для работы с blog_users  
CREATE OR REPLACE FUNCTION remove_blog_editor(p_blog_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_blog_owner_id UUID;
BEGIN
  -- Получаем владельца блога
  SELECT owner_id INTO v_blog_owner_id 
  FROM blogs 
  WHERE id = p_blog_id;
  
  -- Проверяем права
  IF v_blog_owner_id != auth.uid() AND NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Access denied: only blog owner or admin can remove editors';
  END IF;
  
  -- Удаляем пользователя из блога
  DELETE FROM blog_users 
  WHERE blog_id = p_blog_id 
    AND user_id = p_user_id 
    AND role IN ('admin', 'editor');
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
