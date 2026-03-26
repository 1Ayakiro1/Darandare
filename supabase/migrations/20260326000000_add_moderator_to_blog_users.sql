-- Сначала полностью удаляем все возможные ограничения на колонку role
DO $$
DECLARE
    rec RECORD;
BEGIN
    -- Находим и удаляем все ограничения типа CHECK, связанные с таблицей blog_users и содержащие 'role'
    FOR rec IN 
        SELECT conname 
        FROM pg_constraint 
        WHERE conrelid = 'blog_users'::regclass 
          AND contype = 'c' 
          AND pg_get_constraintdef(oid) ILIKE '%role%'
    LOOP
        EXECUTE 'ALTER TABLE blog_users DROP CONSTRAINT IF EXISTS ' || quote_ident(rec.conname) || ' CASCADE';
    END LOOP;
END $$;

-- Явное удаление известных имен
ALTER TABLE blog_users DROP CONSTRAINT IF EXISTS blog_users_role_check CASCADE;

-- Очищаем данные от мусора: убираем пробелы, приводим к нижнему регистру
UPDATE blog_users SET role = LOWER(TRIM(role));

-- Заменяем любые некорректные роли (включая NULL) на 'member'
UPDATE blog_users 
SET role = 'member' 
WHERE role NOT IN ('owner', 'admin', 'member', 'editor', 'moderator') OR role IS NULL;

-- Добавляем новое ограничение
ALTER TABLE blog_users ADD CONSTRAINT blog_users_role_check CHECK (role IN ('owner', 'admin', 'member', 'editor', 'moderator'));

-- Обновляем RLS политику для blog_users, чтобы админы блога могли управлять пользователями
DROP POLICY IF EXISTS "Blog owners and admins can manage blog users" ON blog_users;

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
    OR EXISTS (
      SELECT 1 FROM blog_users bu
      WHERE bu.blog_id = blog_users.blog_id
      AND bu.user_id = auth.uid()
      AND bu.role IN ('admin', 'owner')
    )
  );
