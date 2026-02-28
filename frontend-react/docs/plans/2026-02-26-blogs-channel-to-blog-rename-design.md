# Дизайн: переименование Channel → Blog (полная консистентность)

**Дата:** 2026-02-26  
**Подход:** Переименование в БД «на месте» + приложение в одном релизе; редиректы со старых URL на новые.  
**Цель:** Везде в продукте и в коде — «Блог» / blog; единая терминология и схема хранения изображений.

---

## Секция 1: Границы и терминология (утверждено)

### Что переименовываем в «блог» (blog)

- Сущность «канал» в смысле Telegram-style channel: авторский блог с постами, подписками, редакторами, банами.
- Везде в продукте для пользователя: «Блог», «блоги», «создать блог», «лента блога», «подписаться на блог» и т.д.
- В коде и БД: `channel` → `blog` (таблицы, колонки, типы, API, роуты, ключи локалей).

### Что не трогаем

- **Discussion channels / categories** — левая панель на странице обсуждений (`discussion_categories`). В UI могут называться «каналы обсуждений» или «рубрики»; переименование их в «блоги» не делаем.
- **Упоминания «channel» в других контекстах** (настройки, описания тем) — оставляем или правим точечно, без массовой замены из-за блогов.

**Итог:** «channel → blog» только для сущности «канал как блог с постами» (таблицы channels, channel_subscriptions, посты с channel_id и всё связанное).

---

## Секция 2: База данных — миграция переименования (утверждено)

**Стратегия:** одна миграция (например `057_rename_channels_to_blogs.sql`), переименование объектов без дублирования таблиц. Порядок важен из-за FK и триггеров.

### 2.1 Таблицы и колонки

| Было | Стало |
|------|--------|
| `channels` | `blogs` |
| `channel_hubs` | `blog_hubs` |
| `channel_subscriptions` | `blog_subscriptions` |
| `channel_editors` | `blog_editors` |
| `channel_bans` | `blog_bans` |
| `channel_hubs.channel_id` | `blog_hubs.blog_id` |
| `channel_subscriptions.channel_id` | `blog_subscriptions.blog_id` |
| `channel_editors.channel_id` | `blog_editors.blog_id` |
| `channel_bans.channel_id` | `blog_bans.blog_id` (после переименования таблицы) |
| `posts.channel_id` | `posts.blog_id` |

Все FK на `channels(id)` становятся FK на `blogs(id)`; в дочерних таблицах колонки `channel_id` → `blog_id`.

### 2.2 Индексы

Переименовать/пересоздать по новым именам таблиц и колонок:

- `idx_channels_owner` → `idx_blogs_owner`
- `idx_channels_slug` → `idx_blogs_slug`
- `idx_channels_realm` → `idx_blogs_realm`
- `idx_channel_hubs_hub` → `idx_blog_hubs_hub`
- `idx_channel_subscriptions_channel` → `idx_blog_subscriptions_blog`
- `idx_channel_editors_user` → `idx_blog_editors_user`
- `idx_channel_bans_user` → `idx_blog_bans_user`
- `idx_channel_bans_expires` → `idx_blog_bans_expires`
- `idx_posts_channel_id` → `idx_posts_blog_id`
- `idx_posts_channel_created` → `idx_posts_blog_created`

### 2.3 Ограничения (CHECK, PK, FK, UNIQUE)

- CHECK: пересоздать с новыми именами таблиц (например `blogs_name_length`, `blogs_description_length`).
- PK/FK: при переименовании таблиц и колонок обновить все FK на `blogs(id)` и колонки `blog_id`.
- UNIQUE: например `blog_subscriptions (user_id, blog_id)`.

### 2.4 RLS-политики

- Удалить старые политики с `channel*` таблиц.
- Создать новые для `blogs`, `blog_hubs`, `blog_subscriptions`, `blog_editors`, `blog_bans` с теми же правилами, ссылки на `blogs` и `blog_id`.
- В политиках для `posts` и `post_comments` заменить проверки с `channel_id` на `blog_id` и вызовы новых функций.

### 2.5 Функции и триггеры

- `is_banned_in_channel(p_channel_id, p_user_id)` → `is_banned_in_blog(p_blog_id, p_user_id)`; внутри — `blog_bans`, `blog_id`.
- `is_channel_owner_or_editor(p_channel_id, p_user_id)` → `is_blog_owner_or_editor(p_blog_id, p_user_id)`; внутри — `blogs`, `blog_editors`, `blog_id`.
- `check_channel_hubs_max_3()` → `check_blog_hubs_max_3()`; таблица `blog_hubs`, колонка `blog_id`.
- `sync_channel_subscribers_count()` → `sync_blog_subscribers_count()`; таблицы `blog_subscriptions`, `blogs`, колонка `blog_id`.
- `check_channel_subscription_not_banned()` → `check_blog_subscription_not_banned()`; вызов `is_banned_in_blog`.
- `notify_channel_subscribers_new_post()` → `notify_blog_subscribers_new_post()`; таблица `blog_subscriptions`, колонка `blog_id`.

Триггеры перевесить на новые таблицы и функции.

### 2.6 RPC и представления

- В `for_you_feed` (056): `LEFT JOIN channels ch ON ch.id = po.channel_id` → `LEFT JOIN blogs b ON b.id = po.blog_id`; в payload ключи `channel` / `channel_id` → `blog` / `blog_id`.
- В `search_posts` и других RPC, где есть ссылки на `channels`/`channel_id`, заменить на `blogs`/`blog_id` и в выдаче отдавать `blog`/`blog_id`.

### 2.7 Тип уведомления

- В таблице/логике уведомлений: тип `channel_new_post` переименовать в `blog_new_post` (обновить существующие строки и триггер).

### 2.8 Порядок в миграции

1. Создать новые функции (`is_banned_in_blog`, `is_blog_owner_or_editor`, `check_blog_hubs_max_3`, `sync_blog_subscribers_count`, `check_blog_subscription_not_banned`, `notify_blog_subscribers_new_post`).
2. Удалить триггеры со старых таблиц.
3. Переименовать таблицы: `channel_bans` → `blog_bans`, `channel_editors` → `blog_editors`, `channel_subscriptions` → `blog_subscriptions`, `channel_hubs` → `blog_hubs`, `channels` → `blogs`.
4. В `posts`: переименовать колонку `channel_id` → `blog_id`; обновить индексы и FK.
5. В `blog_hubs`, `blog_subscriptions`, `blog_editors`, `blog_bans`: переименовать колонки `channel_id` → `blog_id`, обновить FK на `blogs(id)`.
6. Пересоздать индексы и RLS-политики.
7. Пересоздать триггеры.
8. Обновить RPC (`for_you_feed`, `search_posts`) и тип уведомления на `blog_new_post`.

---

## Секция 3: Хранилище (R2 / Supabase) и пути изображений (утверждено)

### 3.1 Папки и префиксы

| Было | Стало |
|------|--------|
| `channels` (аватар блога) | `blogs` |
| `channel-banners` (баннер блога) | `blog-banners` |

Остальное без изменений: `avatars`, `covers`, `articles`.

В `r2-upload.ts` и `upload.ts`: тип папок и все ветки (R2/Supabase), где фигурируют `channels` / `channel-banners`, перевести на `blogs` / `blog-banners`.

### 3.2 Превью изображений постов

- Сейчас: `ChannelPostEditor` вызывает `uploadImage(imageFile, 'articles')` → путь `articles/{userId}/...`; в БД встречаются старые пути `channels/{channelId}/...` → 404.
- Решение: превью поста хранить под префиксом блога: **`blogs/{blogId}/{timestamp}-{random}.{ext}`**. При публикации/редактировании поста вызывать загрузку с папкой `blogs` и передавать **blogId** (как сейчас channelId). В `r2-upload.ts`/`upload.ts` для папки `blogs` добавить опциональный параметр `blogId` и формировать ключ `blogs/{blogId}/...` (аналогично `articleId` для статей).
- Аватар блога: оставить `blogs/{userId}/...` (или при необходимости позже перейти на `blogs/{blogId}/...`). Баннер: `blog-banners/{userId}/...`.
- Старые записи в БД с путём `articles/...` или `channels/...` не трогаем; новые загрузки — только по новой схеме.

### 3.3 Supabase Storage

Если используется: те же имена папок и префиксы — `blogs`, `blog-banners`; в `upload.ts` в путях и метаданных (`folder`) заменить `channels`/`channel-banners` на `blogs`/`blog-banners`.

### 3.4 Метаданные и удаление старых файлов

- В `image_uploads` (если есть): значение `folder` — `channels` → `blogs`, `channel-banners` → `blog-banners`.
- Логика удаления старых файлов (аватар/баннер блога): префиксы заменить на `blogs` и `blog-banners`; для превью постов при `folder === 'blogs'` и переданном `blogId` удалять только файлы под `blogs/{blogId}/`.

---

## Секция 4: API, типы, query keys (фронт) — черновик

*(Будет дополнено после утверждения.)*

### 4.1 Файлы и модули

- `src/api/channels.ts` → `src/api/blogs.ts` (переименовать файл; все функции и экспорты с channel → blog).
- `src/types/channel.ts` → `src/types/blog.ts` (типы Channel → Blog, CreateChannelInput → CreateBlogInput и т.д.).
- `src/lib/channel-constants.ts` → `src/lib/blog-constants.ts` (константы CHANNEL_* → BLOG_*, POST_* оставить или при необходимости переименовать только то, что относится к «каналу»).

### 4.2 Типы (TypeScript)

- `Channel` → `Blog`.
- `CreateChannelInput` → `CreateBlogInput`.
- `UpdateChannelInput` → `UpdateBlogInput`.
- `ChannelsQueryParams` → `BlogsQueryParams`.
- `ChannelEditor` → `BlogEditor` (поля `channel_id` → `blog_id`).
- `ChannelBan` → `BlogBan` (поля `channel_id` → `blog_id`).
- В `Post`: `channel_id` → `blog_id`, вложенный объект `channel` → `blog` (например `post.blog`, тип `{ id, name, slug, avatar_url }`).

### 4.3 Query keys (queryConstants)

- `queryKeys.channelBySlug` → `queryKeys.blogBySlug`.
- `queryKeys.postsChannel(channelId)` → `queryKeys.postsBlog(blogId)`.
- `queryKeys.subscribedChannels` → `queryKeys.subscribedBlogs`.
- Все ключи, содержащие «channel», перевести на «blog» в соответствии с новыми API.

### 4.4 Зависимые модули

- Все импорты из `@/api/channels` заменить на `@/api/blogs`; вызовы и имена функций (getChannelBySlug → getBlogBySlug, createChannel → createBlog и т.д.).
- Все импорты из `@/types/channel` → `@/types/blog`.
- Константы из `channel-constants` импортировать из `blog-constants`.
- В `posts.ts`: в ответах и параметрах `channel_id` → `blog_id`, вложенный `channel` → `blog`; вызовы `isChannelOwnerOrEditor` → `isBlogOwnerOrEditor`, `isUserBannedInChannel` → `isUserBannedInBlog` (имена в blogs.ts).

---

## Секция 5: Роутинг и URL (черновик)

- Маршруты: `/:realm/community/channels` → `/:realm/community/blogs`; `channels/create` → `blogs/create`; `channels/:slug` → `blogs/:slug`.
- Файлы роутов: `$realm.community.channels.tsx` → `$realm.community.blogs.tsx`, `channels.create` → `blogs.create`, `channels.$slug` → `blogs.$slug`.
- Редиректы: постоянные редиректы (301 или 302) с `/community/channels` и `/community/channels/*` на `/community/blogs` и `/community/blogs/*` (с учётом realm), чтобы старые ссылки и закладки работали.
- В приложении: все ссылки и `navigate()` с `/channels/` заменить на `/blogs/`.
- Константы путей в `constants.ts`, `getParentPath`, `PATH_TO_TITLE_KEY` и т.д.: все вхождения `channels` заменить на `blogs`.

---

## Секция 6: UI и локали (черновик)

- Ключи локалей: `createChannel.*` → `createBlog.*`, `channel.*` → `blog.*`, `appShell.secondPanel.posts.*` при необходимости (если там «канал») — заменить копирайт на «блог». Все строки с «канал»/«channel» в контексте блогов → «блог»/«blog».
- Файлы: `en.json`, `ru.json` — массовая замена ключей и текстов в рамках раздела блогов.
- Компоненты: все использования `t('createChannel.*')`, `t('channel.*')` и т.п. перевести на `t('createBlog.*')`, `t('blog.*')`.
- Второй панель: подписанные «каналы» → подписанные «блоги» (ссылки уже на `/blogs/:slug` после смены роутов).

---

## Секция 7: Компоненты и страницы (черновик)

- `CreateChannelPage` → `CreateBlogPage` (или оставить имя файла и только контент/импорты).
- `ChannelPage` → `BlogPage` (страница одного блога).
- `ChannelPostEditor` → `BlogPostEditor` (props channelId → blogId).
- `ChannelInfoContent`, `ChannelInfoSheet`, `ChannelManageSheet` → `BlogInfoContent`, `BlogInfoSheet`, `BlogManageSheet`.
- `PostCard`, `PostDetailPage`, каталог постов: везде `channel` → `blog`, `channel_id` → `blog_id`, ссылки на `/blogs/:slug`.
- AppShellSecondPanel: список подписанных каналов → подписанных блогов (данные из getSubscribedBlogs, ссылки `/blogs/:slug`).
- Уведомления: тип `channel_new_post` → `blog_new_post`; экшены и тексты «канал» → «блог».

---

## Секция 8: Тестирование и порядок деплоя (черновик)

- Тесты: обновить все тесты, использующие channels/channel_id (моки, ключи, ожидаемые URL).
- Миграция: применить первой в том же деплое, что и новая версия приложения (миграция до или при старте приложения).
- Редиректы: убедиться, что старые URL редиректят на новые и что подписки/закладки продолжают работать.
- Проверка: создание блога, публикация поста с картинкой, подписка, отображение в ленте и в For You, уведомление о новом посте.

---

## Секция 9: Упущенные и неочевидные моменты (аудит)

Ниже — что легко пропустить при переименовании и что стоит продумать заранее.

### 9.1 Уведомления (полный контур)

- **Тип в БД и коде:** `channel_new_post` → `blog_new_post`. В миграции: обновить существующие строки в `notifications` (UPDATE ... SET type = 'blog_new_post' WHERE type = 'channel_new_post'), переименовать триггер и функцию.
- **Типы в TypeScript:** `src/types/notification.ts` — убрать `'channel_new_post'` из union и массива `NOTIFICATION_TYPES`, добавить `'blog_new_post'`.
- **Обработка в UI:** `src/lib/notifications.ts` — во всех `switch (type)` заменить `case 'channel_new_post':` на `case 'blog_new_post':` (иконка, сообщение, action URL, action label). Action URL для поста уже ведёт на `/community/posts/:id` — менять не нужно.
- **Локали:** ключ `notifications.messages.channelNewPost` → `notifications.messages.blogNewPost`; текст «published a new post in a channel you follow» → «…in a blog you follow» (и аналогично в ru).
- **Категории фильтра:** `src/lib/notificationCategories.ts` — в массиве для постов заменить `'channel_new_post'` на `'blog_new_post'`.
- **Документация:** `docs/NOTIFICATIONS_ACTIONS_AUDIT.md` — обновить упоминания channel_new_post и «канал» в контексте блогов.

### 9.2 Жалобы (Report) и админка

- **ReportTargetType:** `src/components/ReportDialog.tsx` — тип `'channel'` заменить на `'blog'`. Везде, где открывают ReportDialog для «канала» (например `ChannelPage` с `targetType="channel"`), заменить на `targetType="blog"`.
- **Локали админки:** в `admin.reports.targetTypes` (и при необходимости в `admin.audit.targetTypes`) добавить ключ `blog` и убрать или замапить `channel` на «Блог», чтобы в списке жалоб и в аудите отображалось «Блог».
- **Edge Function admin-panel:** использует `content_type`: `article` | `post` | …; таблиц «channels» там нет, только `articles`, `posts`. Переименование сущности в приложении не требует изменений в admin-panel (если только бэкенд жалоб не сохраняет target_type в БД — тогда в БД будет значение `blog` вместо `channel` после смены типа).

### 9.3 For You и поиск (RPC + трансформы)

- **RPC for_you_feed:** в 056 payload поста содержит `channel` и `channel_id`. После миграции: в RPC возвращать `blog` и `blog_id`, JOIN с `blogs`. В `src/api/forYou.ts` ничего не менять, если `transformPost` в `posts.ts` принимает payload с полем `blog` (вместо `channel`) и маппит в `post.blog` и `post.blog_id`.
- **transformPost в posts.ts:** сейчас ожидает `r.channel` и `r.channel_id`. После смены контракта RPC и Supabase select: заменить на `r.blog` и `r.blog_id`, в возвращаемом объекте Post — `blog` и `blog_id`. Все компоненты, читающие `post.channel` / `post.channel_id`, перевести на `post.blog` / `post.blog_id`.
- **search_posts (055):** не возвращает объект channel/blog в результате — только hubs из post_hubs. Менять не обязательно, если посты в поиске не отображают «блог» по slug. Если отображают — добавить в RPC выборку blog (id, name, slug, avatar_url) и возвращать в результате; на фронте использовать после переименования как `blog`.

### 9.4 Slug блога: глобальная уникальность

- В миграции 033 у `channels` колонка `slug` — **UNIQUE глобально** (не по realm). То есть два блога в разных realm (IT и Science) не могут иметь один и тот же slug. После переименования в `blogs` ограничение сохраняется.
- **Решение на будущее (не в рамках этого рефактора):** если нужны одинаковые slug в разных realm, ввести UNIQUE (realm_id, slug) и убрать глобальный UNIQUE на slug. Сейчас достаточно зафиксировать в плане: «slug блога остаётся глобально уникальным».

### 9.5 Таблица post_hubs

- Таблица `post_hubs` (пост ↔ хабы) в 033 не удалена, из неё только удалили данные. Посты сейчас привязаны к блогу; хабы поста могут наследоваться от `channel_hubs` (→ `blog_hubs`) или заполняться отдельно. В коде создания поста (`createPost`) не видно вставки в `post_hubs` — хабы отображаются от блога.
- В RPC `search_posts` и `for_you_feed` хабы поста берутся из `post_hubs`. Если при публикации поста `post_hubs` не заполняется, то hubs в ответах будут пустыми; если заполняется из `blog_hubs` — нужно после переименования убедиться, что синхронизация (если есть) ссылается на `blog_hubs`. В рамках переименования channel → blog таблицу `post_hubs` не переименовываем; при необходимости отдельно решить: синхронизировать ли post_hubs с blog_hubs при публикации.

### 9.6 React Router: сгенерированные типы

- После переименования файлов роутов (`channels` → `blogs`) нужно пересобрать проект, чтобы `.react-router/types/` обновился. Файлы `+types/$realm.community.channels.*.ts` исчезнут, появятся `+types/$realm.community.blogs.*.ts`. Любой код, который импортирует типы из этих сгенерированных файлов или использует пути типа `/:realm/community/channels/:slug`, обновить.

### 9.7 Редиректы на уровне хостинга

- На Cloudflare Pages для SPA обычно не настраивают отдельные редиректы для каждого пути — отдаётся index.html. Редирект со старых URL `/community/channels/*` на `/community/blogs/*` можно делать **на клиенте**: в корневом layout или в роутере при первом рендере проверять pathname и при совпадении с `/community/channels` или `/community/channels/*` делать `navigate('/community/blogs/...', { replace: true })`. Альтернатива: _redirects (Netlify-style) или Cloudflare Pages Redirects в настройках проекта, если нужны 301 на уровне HTTP.
- Учесть **realm** в пути: `/:realm/community/channels/:slug` → `/:realm/community/blogs/:slug`; `/:realm/community/channels/create` → `/:realm/community/blogs/create`; `/:realm/community/channels` → `/:realm/community/posts` (или на `/blogs` — по решению).

### 9.8 PWA и Service Worker

- В `vite.config.ts` у Workbox указан `navigateFallbackDenylist: [/^\/api/, ...]`. Пути `/community/channels/*` не в denylist — кеширование и fallback работают как для остальных страниц. После смены на `/blogs/*` отдельно менять конфиг PWA не нужно. Старые закладки с `/channels/` при клиенте редиректе откроют новый URL.

### 9.9 Supabase Realtime

- В `useNotificationRealtime.ts` используется переменная `channelRef` и `supabase.channel(...)` — это **Supabase Realtime Channel** (подписка на изменения), не сущность «блог». Переименовывать не нужно.

### 9.10 Edge Function admin-panel

- В коде есть `adminClient.channel(...)` — это Realtime. Параметр `content_type` для модерации — `article` | `post` | …; таблицы `channels` в edge function нет. Изменений не требуется.

### 9.11 Документация и анализы в репозитории

- Обновить упоминания «канал»/channels в контексте блогов в: `docs/analysis-blogs-channels-telegram-audit.md`, `docs/analysis-community-page-deep-dive.md`, `docs/APPSHELL_CURRENT_OVERVIEW.md`, `docs/REACT_ROUTER_7_POST_MIGRATION_AUDIT.md`, `docs/plans/2026-02-right-panel-telegram-style-plan.md`, `docs/brainstorms/2026-02-23-blogs-channels-telegram-style-brainstorm.md`, `docs/NOTIFICATIONS_ACTIONS_AUDIT.md`, `todo.md` (если там есть задачи про каналы). Не трогать контекст «Discussion Channels» (рубрики обсуждений).

### 9.12 Локали: все ключи с «channel» в контексте блогов

- Явно пройти и заменить: `createChannel.*` → `createBlog.*`, `channel.*` → `blog.*`, `posts.feedPlaceholder`, `posts.catalogNoResults`, `posts.catalogEmptyDescription`, `appShell.secondPanel.posts.*` (если там «канал»), `notifications.messages.channelNewPost` → `blogNewPost`, `admin.reports.targetTypes.channel` → `blog` (и текст «Channel» → «Blog»). В переводах ru/en заменить копирайт «канал»/«Channel» на «блог»/«Blog» только там, где речь о блогах с постами. Не менять: «Discussion Channels», «Private communication channels», «Multi-channel» и т.п., где «channel» в другом значении.

### 9.13 Константы и тесты

- `constants.test.ts`: тесты `getParentPath('/community/channels/create')` и `getParentPath('/community/channels/some-slug')` обновить на пути с `blogs`.
- `PostsPage.test.tsx`: моки `@/api/channels` заменить на `@/api/blogs`, имена функций и ключи (subscribedChannels → subscribedBlogs и т.д.).
- Другие тесты: поиск по проекту по «channel» в тестах (кроме RealtimeChannel, discussion channels) и замена на blog.

### 9.14 Порядок миграции БД (напоминание)

- При переименовании таблиц с FK: в Postgres переименование таблицы автоматически переименовывает связанные FK constraints (имя constraint может содержать старое имя таблицы). Индексы при RENAME TABLE не переименовываются автоматически — их нужно переименовать отдельно (или DROP и CREATE заново). RLS policies привязаны к таблице — после RENAME они остаются на новой таблице. Триггеры нужно пересоздать на новых таблицах и функциях. Рекомендация: сначала создать новые функции, удалить триггеры, переименовать таблицы и колонки, пересоздать индексы и политики, затем триггеры и обновить RPC.

---

## Чеклист реализации (сводка)

**БД и бэкенд**
- [ ] Миграция 057: переименование таблиц, колонок, индексов, функций, триггеров, RLS, RPC for_you_feed (и при необходимости search_posts), тип уведомления; обновить существующие строки notifications (channel_new_post → blog_new_post).
- [ ] RPC: в payload поста возвращать `blog` / `blog_id` вместо `channel` / `channel_id`.

**Хранилище**
- [ ] R2/upload: папки `blogs`, `blog-banners`; путь превью поста `blogs/{blogId}/...`; параметр blogId в upload; логика удаления старых файлов.

**API и типы**
- [ ] API: `channels.ts` → `blogs.ts`, типы `channel.ts` → `blog.ts`, константы `channel-constants` → `blog-constants`.
- [ ] В `posts.ts`: transformPost ожидает `blog`/`blog_id`; все вызовы isChannelOwnerOrEditor/isUserBannedInChannel → isBlogOwnerOrEditor/isUserBannedInBlog.
- [ ] Query keys: postsChannel → postsBlog, channelBySlug → blogBySlug, subscribedChannels → subscribedBlogs; обновить все места использования.

**Роутинг и навигация**
- [ ] Роуты: файлы и пути `channels` → `blogs`; редиректы со старых URL (клиент или _redirects/Cloudflare).
- [ ] Константы путей, getParentPath, PATH_TO_TITLE_KEY, constants.test.ts.

**Уведомления**
- [ ] Тип: `notification.ts` и NOTIFICATION_TYPES — blog_new_post; notifications.ts (иконка, сообщение, action, label); notificationCategories.ts; локали channelNewPost → blogNewPost.

**Жалобы и админка**
- [ ] ReportDialog: ReportTargetType `channel` → `blog`; ChannelPage и др. targetType="blog"; локали admin.reports.targetTypes.blog.

**UI и локали**
- [ ] Локали: createBlog.*, blog.*, posts.* (feedPlaceholder, catalogNoResults и т.д.), appShell.secondPanel.posts, все копирайты «канал»/«Channel» в контексте блогов → «блог»/«Blog».

**Компоненты и страницы**
- [ ] Компоненты и страницы: переименование (ChannelPage → BlogPage, CreateChannelPage → CreateBlogPage, ChannelPostEditor → BlogPostEditor, ChannelInfo*, ChannelManageSheet); везде post.channel → post.blog, channel_id → blog_id, ссылки /blogs/:slug.
- [ ] AppShellSecondPanel: getSubscribedBlogs, ссылки на /blogs/:slug.

**Документация и тесты**
- [ ] Документы: analysis-blogs-channels-telegram-audit, NOTIFICATIONS_ACTIONS_AUDIT, analysis-community-page-deep-dive, APPSHELL_CURRENT_OVERVIEW, brainstorms и др. — обновить «канал» в контексте блогов.
- [ ] Тесты: constants.test.ts (пути blogs), PostsPage.test.tsx (моки blogs), остальные тесты по поиску «channel».
- [ ] Пересборка: проверить сгенерированные типы React Router после переименования роутов.
