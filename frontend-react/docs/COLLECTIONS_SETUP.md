# Коллекции — снято с продукта

Функционал коллекций (сборники статей) **полностью удалён** из фронтенда и API.

Чтобы убрать объекты из БД Supabase (таблицы, функции, типы), примените миграцию:

- **014_drop_collections_fully.sql** — удаляет `collections`, `collection_members`, `collection_articles`, `collection_likes`, `collection_saves`, связанные RLS, триггеры и RPC.

Применение: Supabase Dashboard → SQL Editor → вставить содержимое `supabase-migrations/014_drop_collections_fully.sql` → Run.

Миграции 005, 007, 013 (создание таблиц коллекций) удалены из репозитория. Для уже развёрнутых БД с коллекциями достаточно применить 014.
