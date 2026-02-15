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

- **Создание коллекции:** модальное окно (десктоп) / drawer снизу (мобильные). Открывается с `/collections` по кнопке «Создать» или по ссылке `/collections/create` (редирект на `/collections` с открытой модалкой). В диалоге «Добавить в коллекцию» — кнопка «Создать и добавить» открывает ту же модалку с последующим добавлением статьи.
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

### Если при создании коллекции приходит 404 на `/rest/v1/collections`

1. **Проверьте проект и таблицу**
   - В `.env` должен быть тот же проект, что в Dashboard: `VITE_SUPABASE_URL=https://<ref>.supabase.co`.
   - В Dashboard → **Table Editor** убедитесь, что есть таблица **`public.collections`**. Если её нет — примените миграции 005 и 007 (см. выше).

2. **Таблица есть, но 404 остаётся**  
   PostgREST кэширует схему. После создания таблиц через SQL иногда нужно обновить кэш:
   - **Dashboard** → **Project Settings** (иконка шестерёнки) → **API**.
   - Найдите опцию **«Reload schema»** / **«Reload API schema»** (если есть) и нажмите.
   - Либо сделайте любое изменение схемы в SQL Editor (например комментарий к таблице) и сохраните — часто это заставляет обновить кэш.
   - Подождите 10–30 секунд и повторите создание коллекции в приложении.

3. **Проверка API вручную**  
   В браузере или через curl (подставьте свой anon key и при необходимости Authorization с JWT):
   ```bash
   curl -X POST "https://<REF>.supabase.co/rest/v1/collections" \
     -H "apikey: <VITE_SUPABASE_ANON_KEY>" \
     -H "Authorization: Bearer <JWT_ACCESS_TOKEN>" \
     -H "Content-Type: application/json" \
     -H "Prefer: return=representation" \
     -d '{"title":"Test","description":null,"is_public":true}'
   ```
   Если здесь приходит 404 — проблема на стороне Supabase (схема/кэш). Если 200/201 — проблема в приложении (URL, ключ, заголовки).

4. **Полное пересоздание таблиц (если 404 не исчезает)**  
   Миграция **013_collections_drop_and_recreate.sql** удаляет все объекты коллекций (таблицы, тип, функции, триггеры, политики) и создаёт их заново. Это заставляет PostgREST заново подхватить схему.  
   **Внимание:** все данные в таблицах коллекций будут удалены.  
   - Применить в SQL Editor: скопировать и выполнить весь файл `supabase-migrations/013_collections_drop_and_recreate.sql`.  
   - После выполнения снова выполнить пункты 2 и 3 (Reload schema при наличии, проверка API).

После этого коллекции должны полностью работать и на бэкенде, и в интерфейсе.
