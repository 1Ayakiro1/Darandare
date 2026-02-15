# Коллекции статей — как довести до рабочего состояния

## Состояние бэкенда

Логика коллекций **реализована в миграциях** Supabase. Чтобы они заработали, миграции нужно **применить** в вашем проекте Supabase.

### 1. Применить миграции

В порядке применения:

1. **005_collections.sql** — таблицы `collections`, `collection_members`, `collection_articles`, `collection_likes`, `collection_saves`, RLS, триггеры, RPC (`collection_join_by_token`, `toggle_collection_like`, `toggle_collection_save`).
2. **007_collections_rls_fix_recursion.sql** — исправление рекурсии RLS (политика SELECT для `collections` через `user_is_collection_member`).

Как применить:

- **Supabase Dashboard:** SQL Editor → вставить содержимое файла → Run.
- **Supabase CLI:** `supabase db push` или `supabase migration up` (если миграции подключены к проекту).

### 2. Проверить зависимости

- Таблица **`public.articles`** должна существовать, с полем **`id UUID`**.  
  Если у вас `articles.id` имеет тип `BIGINT`, в `005_collections.sql` в таблице `collection_articles` замените:
  - `article_id UUID NOT NULL REFERENCES public.articles(id)`  
  на:
  - `article_id BIGINT NOT NULL REFERENCES public.articles(id)`  
  и заново примените миграцию (или создайте отдельную миграцию с `ALTER`).
- Таблица **`public.profiles`** используется в API для отображения владельцев и участников; её создание обычно в более ранних миграциях.

### 3. Если триггеры падают при применении 005

В части миграции с триггерами используется синтаксис `EXECUTE FUNCTION`. В старых версиях Postgres может требоваться `EXECUTE PROCEDURE`. Если видите ошибку вида `syntax error at "FUNCTION"`, замените в 005 все вхождения:

- `EXECUTE FUNCTION` → `EXECUTE PROCEDURE`

и снова выполните только эти `CREATE TRIGGER` (или пересоздайте триггеры вручную).

### 4. Проверка после применения

- В Table Editor должны появиться: `collections`, `collection_members`, `collection_articles`, `collection_likes`, `collection_saves`.
- В Database → Functions: `user_is_collection_member`, `collection_join_by_token`, `toggle_collection_like`, `toggle_collection_save`, `collections_updated_at`, `collection_likes_count_sync`, `collection_saves_count_sync`, `collections_after_insert_add_owner`.

---

## Состояние фронтенда (после правок в репозитории)

- **Создание коллекции:** `/collections/create` — форма (название, описание) → после сохранения редирект на страницу коллекции.
- **Список:** `/collections` — табы «Все» / «Мои» / «Сохранённые», поиск, карточки.
- **Страница коллекции:** `/collections/:id` — просмотр, лайк/сохранение, приглашение, удаление статей (для редактора/владельца).
- **Редактирование коллекции:** `/collections/:id/edit` — форма названия, описания, публичности (и при необходимости обложки).
- **Добавление статьи в коллекцию:** на странице статьи — кнопка «Добавить в коллекцию» → выбор коллекции или создание новой.
- **Присоединение по ссылке:** `/collections/join/:token` — вступление в коллекцию по инвайт-токену.

---

## Краткий чеклист «всё в порядке»

- [ ] Миграции 005 и 007 применены в Supabase.
- [ ] Тип `articles.id` совпадает с типом `collection_articles.article_id` (UUID или BIGINT).
- [ ] Триггеры созданы (при ошибке — попробовать `EXECUTE PROCEDURE` вместо `EXECUTE FUNCTION`).
- [ ] На фронте есть маршрут `/collections/:id/edit` и страница редактирования.
- [ ] На странице статьи есть кнопка «Добавить в коллекцию» и диалог выбора/создания коллекции.

После этого коллекции должны полностью работать и на бэкенде, и в интерфейсе.
