-- Полное удаление функционала коллекций из БД (таблицы, типы, функции, триггеры).
-- Фронтенд и API коллекций удалены; эта миграция убирает объекты в Supabase.
-- Применять: Supabase Dashboard → SQL Editor или supabase db push.

-- 1. Таблицы (порядок из-за FK: дочерние → collections)
DROP TABLE IF EXISTS public.collection_likes CASCADE;
DROP TABLE IF EXISTS public.collection_saves CASCADE;
DROP TABLE IF EXISTS public.collection_articles CASCADE;
DROP TABLE IF EXISTS public.collection_members CASCADE;
DROP TABLE IF EXISTS public.collections CASCADE;

-- 2. Тип и функции
DROP TYPE IF EXISTS public.collection_member_role CASCADE;

DROP FUNCTION IF EXISTS public.user_is_collection_member(UUID, UUID);
DROP FUNCTION IF EXISTS public.collection_join_by_token(TEXT);
DROP FUNCTION IF EXISTS public.toggle_collection_like(UUID, UUID);
DROP FUNCTION IF EXISTS public.toggle_collection_save(UUID, UUID);
DROP FUNCTION IF EXISTS public.collections_after_insert_add_owner() CASCADE;
DROP FUNCTION IF EXISTS public.collection_saves_count_sync() CASCADE;
DROP FUNCTION IF EXISTS public.collection_likes_count_sync() CASCADE;
DROP FUNCTION IF EXISTS public.collections_updated_at() CASCADE;
