# План: работающие настройки уведомлений (notification preferences)

**Дата:** 2026-02-27  
**Цель:** Сделать тумблеры на странице «Настройки → Уведомления» реально работающими: хранение в БД, загрузка при открытии, сохранение по API, учёт при создании уведомлений в триггерах. Без костылей и техдолга.

**Статус:** План (код не пишем до утверждения).

---

## 1. Текущее состояние (аудит)

### 1.1 Фронт

- **NotificationsSettings.tsx:** три тумблера — «Уведомлять о новых комментариях к моим статьям», «Уведомлять о реакциях», «Уведомлять о добавлении моей статьи в коллекцию». Состояние только в React (`useState`), начальные значения захардкожены (`true`). Кнопка «Сохранить» делает fake delay 500 ms и тост; в API ничего не уходит.
- **Маппинг на типы уведомлений:**
  - Комментарии к статьям → `comment`, `comment_reply` (триггеры: `notify_on_article_comment`, `notify_on_comment_reply`).
  - Реакции → `article_like`, `comment_like` (триггеры: `notify_on_article_reaction`, `notify_on_comment_reaction`). Опционально позже: `post_reaction` (тот же тумблер или отдельный).
  - Добавление в коллекцию → **типа в БД и триггера сейчас нет.** Нужен новый тип и триггер на `collection_articles` (см. ниже).

### 1.2 Бэкенд (Supabase / Postgres)

- **Таблица `notifications`:** создаётся вне этого репо (в миграциях только RLS и индексы). Поля: `user_id`, `type`, `actor_id`, `article_id`, `comment_id`, `post_id`, `discussion_id`, `realm_id`, `is_read`, `created_at` и т.д. `user_id` = получатель = `auth.uid()`.
- **Создание уведомлений:** только через триггеры (SECURITY DEFINER), миграции: `053_notification_triggers_comment_like_follow_discussion.sql`, `034_channel_editors_bans_edited_notifications.sql`. Обычный пользователь не может делать INSERT в `notifications` (нет политики INSERT для authenticated).
- **Нет таблицы настроек уведомлений:** ни `notification_preferences`, ни полей в `profiles` для этих флагов.

### 1.3 «Добавление в коллекцию»

- Есть таблицы `collections`, `collection_articles` (миграция 015). При добавлении статьи в коллекцию INSERT в `collection_articles` — триггера, создающего уведомление автору статьи, нет.
- В типах уведомлений (`NotificationType`) и в `getNotificationNavigationPath` / `formatNotificationMessage` типа «article_added_to_collection» нет — его нужно добавить по всему стеку.

---

## 2. Рекомендуемая архитектура (best practices)

### 2.1 Где хранить настройки

- **Отдельная таблица `notification_preferences`** (one-to-one с пользователем), а не расширение `profiles`. Так проще добавлять новые флаги, не трогая профиль; один индекс по `user_id`; типичный паттерн для Supabase (см. веб-поиск: user_notification_preferences, RLS по `user_id = auth.uid()`).
- **user_id:** в проекте везде используется `auth.uid()` для текущего пользователя и `user_id` в `notifications` = получатель. Таблицу привязываем к `auth.users(id)` или к `profiles(id)` — в Supabase обычно `profiles.id = auth.users.id`. Для единообразия с `notifications.user_id` и RLS в миграциях использовать тот же источник, что и в `notifications` (если там `profiles(id)` — тогда `profiles(id)`; если явно не задано — брать `auth.users(id)` с ON DELETE CASCADE).

### 2.2 Когда применять настройки

- **В триггерах при INSERT в `notifications`:** перед вставкой строки триггер читает строку из `notification_preferences` для получателя (`user_id`). Если соответствующая настройка выключена — не выполнять INSERT (просто `RETURN NEW` в контексте исходной таблицы). Так уведомления, которые пользователь отключил, вообще не создаются (нет мусора в БД, один источник истины).
- **Альтернатива (отклонена):** фильтровать только на чтении (SELECT). Минусы: в БД копятся лишние строки, путаница с подсчётом непрочитанных, реалтайм привозит «лишние» события.

### 2.3 Типы уведомлений и маппинг на тумблеры

| Тумблер в UI | Типы уведомлений | Триггеры (текущие / новые) |
|--------------|------------------|-----------------------------|
| Комментарии к моим статьям | `comment`, `comment_reply` | `notify_on_article_comment`, `notify_on_comment_reply` |
| Реакции | `article_like`, `comment_like` | `notify_on_article_reaction`, `notify_on_comment_reaction` |
| Добавление в коллекцию | `article_added_to_collection` (новый) | новый триггер на `collection_articles` |

Пост/дискуссии (post_comment, post_reaction, discussion_reply) в текущем UI не настраиваются — оставляем как есть (всегда создаём). При желании позже можно добавить отдельные тумблеры или объединить с «реакциями»/«комментариями».

---

## 3. Схема данных

### 3.1 Таблица `notification_preferences`

- **Расположение:** одна миграция, например `059_notification_preferences.sql`.
- **Структура:**
  - `user_id` uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE (или profiles(id) — согласовать с тем, как в проекте ссылается notifications.user_id).
  - `push_comments` boolean NOT NULL DEFAULT true — комментарии и ответы к статьям.
  - `push_reactions` boolean NOT NULL DEFAULT true — лайки статей и комментариев.
  - `push_add_to_collection` boolean NOT NULL DEFAULT true — добавление моей статьи в чужую коллекцию.
  - `updated_at` timestamptz NOT NULL DEFAULT now().
- **RLS:** включить. Политики: SELECT и UPDATE только для своей строки (`user_id = auth.uid()`). INSERT для своей строки (при первом заходе в настройки можно создавать строку, если её нет). DELETE не обязателен (можно запретить или разрешить только себе).
- **Создание строки при первом входе:** либо триггер на auth.users / profiles (при создании пользователя вставлять дефолтную строку), либо на фронте при первом открытии настроек: если после SELECT строки нет — вызвать INSERT с дефолтами, затем показывать форму. Второй вариант проще и не требует миграции профиля.

### 3.2 Тип уведомления «добавление в коллекцию»

- В БД тип уже хранится как text (например `type text` в `notifications`). Добавить новое значение: `article_added_to_collection`.
- В миграции с триггером на `collection_articles` явно вставлять `type = 'article_added_to_collection'`. При необходимости добавить CHECK или оставить как есть, если там просто text.

---

## 4. Изменения по слоям

### 4.1 Миграции (Supabase)

1. **059_notification_preferences.sql**
   - CREATE TABLE `notification_preferences` (поля выше).
   - RLS и политики (SELECT, INSERT, UPDATE по `user_id = auth.uid()`).
   - Индекс по user_id не нужен (PK).
   - Опционально: триггер updated_at.

2. **060_notification_preferences_in_triggers.sql**
   - Вспомогательная функция: например `get_notification_preference(recipient_id uuid, preference_key text) returns boolean`. Читает из `notification_preferences` строку для `recipient_id`; для ключей `comments`, `reactions`, `add_to_collection` возвращает значение соответствующей колонки; если строки нет — возвращать true (дефолт «всё включено»).
   - Обновить функции триггеров из 053:
     - `notify_on_article_comment`: перед INSERT проверить `get_notification_preference(v_article_author_id, 'comments')`; если false — RETURN NEW без INSERT.
     - `notify_on_comment_reply`: то же для получателя и `'comments'`.
     - `notify_on_article_reaction`: проверить `get_notification_preference(v_article_author_id, 'reactions')`.
     - `notify_on_comment_reaction`: проверить `get_notification_preference(v_comment_author_id, 'reactions')`.
   - Остальные триггеры (follow, post_comment, post_reaction, discussion_reply, channel_new_post) пока не трогаем (нет тумблеров в UI).

3. **061_notify_article_added_to_collection.sql**
   - Триггер AFTER INSERT ON `collection_articles`: взять `article_id` → автор статьи из `articles.author_id`; если автор совпадает с владельцем коллекции — не уведомлять; иначе проверить `get_notification_preference(article_author_id, 'add_to_collection')`; если true — INSERT в `notifications` с type = `article_added_to_collection`, actor_id = owner коллекции (кто добавил), article_id, без comment_id/post_id/discussion_id. Убедиться, что в `notifications` есть колонка для article_id (уже есть по 053).
   - В таблице `notifications` уже есть `article_id` (из 053). Добавить колонку `collection_id` только если нужна навигация «в коллекцию X»; иначе достаточно article_id и actor_id.

### 4.2 API (фронт)

1. **Чтение настроек**
   - Функция `getNotificationPreferences(): Promise<NotificationPreferences>`. Supabase: `from('notification_preferences').select('*').eq('user_id', user.id).maybeSingle()`. Если строки нет — вернуть объект с дефолтами (true, true, true) без записи в БД (запись при первом сохранении).
   - Тип: `NotificationPreferences = { push_comments: boolean; push_reactions: boolean; push_add_to_collection: boolean }`.

2. **Сохранение настроек**
   - Функция `updateNotificationPreferences(prefs: Partial<NotificationPreferences>): Promise<void>`. Upsert в `notification_preferences` по `user_id` (ON CONFLICT (user_id) DO UPDATE). Использовать текущего пользователя из сессии. RLS разрешит только свою строку.

3. **Ключи кэша (TanStack Query)**
   - Выделить queryKey для настроек уведомлений (например в `queryConstants` или рядом с notifications). При сохранении инвалидировать этот ключ.

### 4.3 Страница настроек (NotificationsSettings.tsx)

- При монтировании: запрос `getNotificationPreferences()` (useQuery), начальное состояние формы — из данных запроса (или дефолты, пока грузится).
- Кнопка «Сохранить»: вызов `updateNotificationPreferences(preferences)`, затем инвалидация кэша и тост успеха. Сброс локального «dirty» состояния.
- Кнопка «Сбросить»: восстановить в форме последние сохранённые данные (из кэша или повторный запрос).

### 4.4 Типы и хелперы уведомлений (новый тип)

- **NotificationType:** добавить `'article_added_to_collection'` в тип и в массив NOTIFICATION_TYPES.
- **getNotificationIcon** (lib/notifications.ts): иконка для `article_added_to_collection` (например FolderPlus или аналог).
- **formatNotificationMessage:** ветка для `article_added_to_collection` (ключ в локалях).
- **getNotificationNavigationPath:** для `article_added_to_collection` — ссылка на статью (и при необходимости на коллекцию, если будет collection_id).
- **Локали (ru/en):** ключи для сообщения вида «X добавил вашу статью в коллекцию» и при необходимости для категории/фильтра.

### 4.5 Категории и фильтры (опционально)

- Если на странице уведомлений есть фильтр по типу/категории — добавить «Добавление в коллекцию» в нужную категорию (например «Реакции» или отдельная). Сейчас в коде есть `notificationCategories` и маппинг типов; добавить туда новый тип.

---

## 5. Безопасность и RLS

- Только владелец может читать и обновлять свою строку в `notification_preferences`. INSERT только для своей строки (user_id = auth.uid()).
- Триггеры выполняются с SECURITY DEFINER и заданным search_path; функция `get_notification_preference` должна быть объявлена SECURITY DEFINER или вызываться из триггеров, которые уже работают с привилегиями; триггеры не должны раскрывать чужие настройки наружу — они только решают, вставлять ли строку в notifications.

---

## 6. Тестирование

- **Модульные тесты:** API `getNotificationPreferences` / `updateNotificationPreferences` с моком Supabase (успех, пустая строка → дефолты, ошибка).
- **Интеграция/ручные проверки:** включить/выключить тумблер, сохранить, перезагрузить страницу — значения сохраняются; оставить комментарий от другого пользователя к статье автора — при выключенных «комментариях» уведомление не создаётся; при включённых — создаётся. Аналогично реакции и добавление в коллекцию.
- **Миграции:** применить на dev, проверить создание таблицы, RLS, работу триггеров (вставка/пропуск в зависимости от настроек).

---

## 7. Порядок внедрения (без кода, только шаги)

1. Миграция 059: таблица `notification_preferences` и RLS.
2. Миграция 060: функция `get_notification_preference` и правки триггеров 053 (comment, comment_reply, article_like, comment_like).
3. API на фронте: getNotificationPreferences, updateNotificationPreferences, ключи кэша.
4. NotificationsSettings: подгрузка данных, сохранение через API, сброс.
5. Миграция 061: триггер «добавление в коллекцию» + проверка предпочтения.
6. Фронт: тип `article_added_to_collection` в типах, иконка, сообщение, навигация, локали, категории при необходимости.
7. Тесты и ручная проверка.
8. Обновить REMAINING_DEBT_CHECKLIST: убрать пункт про TODO подключения preferences к бэкенду.

---

## 8. Зависимости и риски

- **Зависимости:** Supabase (миграции), текущая структура таблицы `notifications` (наличие article_id, actor_id). Если `notifications.user_id` ссылается на `profiles(id)`, то в `notification_preferences` лучше ссылаться на тот же `profiles(id)` для консистентности (или на auth.users(id), если везде подразумевается равенство).
- **Риски:** если таблица `notifications` создаётся в другом репозитории/миграции, нужно убедиться, что тип `article_added_to_collection` допустим (нет жёсткого CHECK только на старый набор значений). Обратная совместимость: пользователи без строки в `notification_preferences` считаются «всё включено».

---

## 9. Источники

- Аудит кода: NotificationsSettings.tsx, supabase-migrations 031/042/052/053/034, api/notifications.ts, lib/notifications.ts, types/notification.ts.
- Веб: best practice хранить настройки уведомлений в отдельной таблице (one-to-one, boolean columns, RLS по user_id); условная логика в триггерах Postgres перед INSERT.
- Supabase: RLS, политики SELECT/UPDATE по auth.uid().
- Локально: docs/REMAINING_DEBT_CHECKLIST.md (п. про API preferences/notifications).

---

## 10. Неочевидные моменты и краевые случаи

### 10.1 Что намеренно не трогаем (scope)

- **Типы без тумблеров:** `follow`, `post_comment`, `post_reaction`, `discussion_reply`, `blog_new_post`, `system_announcement` — создаются всегда, настройки в UI для них нет. Явно зафиксировать: «реакции» = только `article_like` и `comment_like`, не `post_reaction`.
- **article_published, discussion_reply_accepted, discussion_mention, poll_ended:** в типах фронта есть, триггеров в 053 нет. При появлении триггеров — решить, к какому тумблеру привязать или ввести новый.

### 10.2 Уже созданные уведомления

- После выключения тумблера **старые** уведомления остаются в списке. Скрываются только **новые** (триггер их не создаёт). Реалтайм не присылает событие, т.к. INSERT не было. Ожидаемое поведение.

### 10.3 Добавление в коллекцию: спам и дедупликация

- Один пользователь может добавить одну статью в **несколько своих коллекций** → несколько INSERT в `collection_articles` → несколько уведомлений автору. Риск спама. Варианты: (1) оставить как есть; (2) в триггере не создавать второе уведомление с тем же (actor_id, article_id) за последние N минут; (3) один тип с метаданными «добавлено в N коллекций». В плане заложен (1); при реализации при желании добавить дедупликацию.

### 10.4 Кто такой actor при «добавление в коллекцию»

- Получатель = автор статьи (`articles.author_id`). Actor = владелец коллекции (`collections.owner_id`). Не уведомлять, если author_id = owner_id (свою статью в свою коллекцию).

### 10.5 Производительность триггеров

- Один SELECT по `notification_preferences` (PK) на срабатывание триггера. Таблица маленькая, поиск по PK дёшев. Кэш в триггерах не нужен в первой итерации.

### 10.6 Нет строки в notification_preferences

- Строки нет → функция в триггере возвращает «включено» (true) для всех флагов. Строку создаём только при первом Save с фронта (или при первом открытии настроек через INSERT с дефолтами).

### 10.7 Ошибки API и UX

- При ошибке сохранения: тост с ошибкой, форму не сбрасывать. При успехе — тост успеха, инвалидация кэша.
- Пока грузятся настройки: не показывать тумблеры в «все вкл» с последующим переключением (мигание). Скелетон или disabled до прихода данных; при пустом ответе — дефолты { true, true, true }.

### 10.8 Миграции и откат

- Порядок: 059 → 060 → 061. Откат в обратном порядке. При откате 060 нужны старые тела триггерных функций (без проверки preferences) — сохранить в комментарии миграции или down-файле.

### 10.9 CHECK на notifications.type

- В репо нет CHECK на `notifications.type`. Если в другом месте он есть, в 061 добавить расширение CHECK, включив `article_added_to_collection`. Перед 061 проверить: `pg_constraint` по таблице `notifications`.

### 10.10 Удаление аккаунта

- ON DELETE CASCADE по user_id — при удалении пользователя строка preferences удалится. Для экспорта данных — включить одну запись в выгрузку.

### 10.11 Закладки vs коллекции

- Тумблер «добавление в коллекцию» — только `collection_articles`. Уведомления при добавлении в закладки (если появятся) — отдельная фича.

План готов к ревью; после утверждения можно переходить к реализации по шагам выше.
