# План реализации: Channel → Blog (переименование)

> **Ссылка на дизайн:** `docs/plans/2026-02-26-blogs-channel-to-blog-rename-design.md`

**Цель:** Полное переименование сущности «канал» (Telegram-style blog) в «блог» в БД, API, роутах, UI и локалях. Один релиз: миграция БД + приложение; редиректы со старых URL.

**Порядок:** Задачи выполняются последовательно; указаны зависимости. После Task 1 приложение должно работать только с новыми именами таблиц/колонок.

---

## Task 1: Миграция БД 057 — переименование channel → blog

**Зависимости:** нет (первый шаг).

**Файл:** `frontend-react/supabase-migrations/057_rename_channels_to_blogs.sql`

**Шаги:**

1. **Новые функции** (создать до переименования таблиц):
   - `is_banned_in_blog(p_blog_id uuid, p_user_id uuid)` — аналог `is_banned_in_channel`, обращается к `blog_bans` (таблица будет переименована позже, в функции временно использовать старые имена или создавать после переименования).
   - Логичнее: сначала переименовать таблицы, затем создать функции с новыми именами. Поэтому порядок: **снять триггеры** → **переименовать таблицы и колонки** → **создать новые функции** → **пересоздать RLS** → **пересоздать триггеры**.

2. **Снять триггеры** (чтобы не было ссылок на старые имена):
   - `trg_notify_channel_new_post` с `posts`
   - `trg_sync_channel_subscribers_count` с `channel_subscriptions`
   - `trg_channel_subscriptions_check_banned` с `channel_subscriptions`
   - `trg_channel_hubs_max_3` с `channel_hubs`

3. **Переименовать таблицы** (порядок с учётом FK):
   - `channel_bans` → `blog_bans`
   - `channel_editors` → `blog_editors`
   - `channel_subscriptions` → `blog_subscriptions`
   - `channel_hubs` → `blog_hubs`
   - `channels` → `blogs`

4. **Переименовать колонки:**
   - В `blog_hubs`: `channel_id` → `blog_id`; FK на `blogs(id)`.
   - В `blog_subscriptions`: `channel_id` → `blog_id`; FK на `blogs(id)`.
   - В `blog_editors`: `channel_id` → `blog_id`; FK на `blogs(id)`.
   - В `blog_bans`: `channel_id` → `blog_id`; FK на `blogs(id)`.
   - В `posts`: `channel_id` → `blog_id`; FK на `blogs(id)`.

5. **Переименовать индексы** (DROP старые, CREATE новые с новыми именами таблиц/колонок). См. дизайн, секция 2.2.

6. **Удалить старые RLS-политики** с переименованных таблиц (политики привязаны к таблице, при RENAME остаются на новой таблице, но имена и условия внутри могут ссылаться на старые имена — пересоздать политики для `blogs`, `blog_hubs`, `blog_subscriptions`, `blog_editors`, `blog_bans` и обновить политики на `posts`/`post_comments` с вызовом новых функций).

7. **Создать новые функции:** `is_banned_in_blog`, `is_blog_owner_or_editor`, `check_blog_hubs_max_3`, `sync_blog_subscribers_count`, `check_blog_subscription_not_banned`, `notify_blog_subscribers_new_post`. В триггере уведомлений тип: `blog_new_post`.

8. **Пересоздать триггеры** на новых таблицах/функциях.

9. **Обновить RPC:** в `for_you_feed` (056 пересоздать в 057 или отдельным миграционным блоком): `LEFT JOIN blogs b ON b.id = po.blog_id`, в payload поста — `blog`, `blog_id`. В `search_posts` при необходимости вернуть объект blog (если используется на фронте).

10. **Уведомления:** `UPDATE notifications SET type = 'blog_new_post' WHERE type = 'channel_new_post';`

**Проверка:** Применить миграцию локально (Supabase CLI / MCP), убедиться, что таблицы и функции есть, RLS включён.

---

## Task 2: R2 и upload — папки и путь превью поста

**Зависимости:** нет (можно параллельно с Task 3, но до публикации новых постов лучше сделать вместе с API).

**Файлы:** `frontend-react/src/lib/r2-upload.ts`, `frontend-react/src/lib/upload.ts`

**Шаги:**

1. В `r2-upload.ts`: тип `R2Folder` — заменить `'channels' | 'channel-banners'` на `'blogs' | 'blog-banners'`. В путях для загрузки: `channels/${userId}` → `blogs/${userId}` (аватар блога), `channel-banners` → `blog-banners`. Для превью поста: добавить опциональный параметр `blogId`; при `folder === 'blogs'` и переданном `blogId` формировать ключ `blogs/{blogId}/{timestamp}-{random}.{ext}`.
2. В `upload.ts`: все упоминания папок `channels`, `channel-banners` заменить на `blogs`, `blog-banners`; в `deleteOldSupabaseFiles` и `deleteOldImageMetadata` — те же имена. Для превью поста при вызове `uploadImage` передавать folder `'blogs'` и при необходимости `blogId` (сигнатуру расширить по аналогии с `articleId`).
3. В `deleteOldFilesFromR2`: поддержать folder `blogs` и при `blogId` удалять только файлы под `blogs/{blogId}/`.

**Проверка:** Создание блога (аватар/баннер) и публикация поста с картинкой сохраняют файлы в `blogs/` и `blog-banners/` (и превью поста в `blogs/{blogId}/`).

---

## Task 3: API — blogs.ts, типы, константы, posts.ts

**Зависимости:** Task 1 выполнена (БД уже с таблицами blogs).

**Файлы:**
- Новые: `src/api/blogs.ts` (копия channels.ts с заменами), `src/types/blog.ts` (из channel.ts), `src/lib/blog-constants.ts` (из channel-constants).
- Редактировать: `src/api/posts.ts`, удалить/заменить импорты из channels.

**Шаги:**

1. **Константы:** Скопировать `channel-constants.ts` → `blog-constants.ts`. Заменить `CHANNEL_*` → `BLOG_*`, `MAX_CHANNEL_HUBS` → `MAX_BLOG_HUBS`. Константы постов (POST_*) оставить.
2. **Типы:** Скопировать `channel.ts` → `blog.ts`. Интерфейсы: `Channel` → `Blog`, `CreateChannelInput` → `CreateBlogInput`, `UpdateChannelInput` → `UpdateBlogInput`, `ChannelsQueryParams` → `BlogsQueryParams`, `ChannelEditor` → `BlogEditor` (channel_id → blog_id), `ChannelBan` → `BlogBan` (channel_id → blog_id).
3. **API:** Скопировать `channels.ts` → `blogs.ts`. Заменить все обращения к таблицам `channels` → `blogs`, `channel_hubs` → `blog_hubs` и т.д., колонки `channel_id` → `blog_id`. Имена функций: `createChannel` → `createBlog`, `getChannelBySlug` → `getBlogBySlug`, `getChannelById` → `getBlogById`, `getChannels` → `getBlogs`, `getSubscribedChannels` → `getSubscribedBlogs`, `subscribeToChannel` → `subscribeToBlog`, `unsubscribeFromChannel` → `unsubscribeFromBlog`, `isSubscribedToChannel` → `isSubscribedToBlog`, `isUserBannedInChannel` → `isUserBannedInBlog`, `isChannelOwnerOrEditor` → `isBlogOwnerOrEditor`, плюс редакторы и баны (getChannelEditors → getBlogEditors и т.д.). Импорты констант из `blog-constants`, типов из `blog.ts`.
4. **posts.ts:** В `transformPost`: входные поля `r.channel` → `r.blog`, `r.channel_id` → `r.blog_id`; в возвращаемом объекте `channel` → `blog`, `channel_id` → `blog_id`. В `postSelectWithChannel` (имя переменной можно оставить или переименовать в postSelectWithBlog) в select: `channel:channels(...)` → `blog:blogs(...)`. Все вызовы `isChannelOwnerOrEditor` → `isBlogOwnerOrEditor`, `isUserBannedInChannel` → `isUserBannedInBlog` (импорт из `@/api/blogs`). Параметры `channelId` → `blogId`, `channel_id` → `blog_id` в createPost и везде. В getPosts: фильтр по channelIds → blogIds, в запросе `channel_id` → `blog_id`.
5. Удалить файлы `src/api/channels.ts`, `src/types/channel.ts`, `src/lib/channel-constants.ts` после переноса и замены всех импортов (сделать в Task 4).

**Проверка:** Типы собираются; вызовы API к Supabase используют таблицы `blogs` и колонки `blog_id`.

---

## Task 4: Query keys и замена импортов/вызовов по приложению

**Зависимости:** Task 3 (blogs.ts и типы есть).

**Файлы:** `src/lib/queryConstants.ts`, все файлы, импортирующие из `@/api/channels`, `@/types/channel`, `@/lib/channel-constants`.

**Шаги:**

1. В `queryConstants.ts`: `postsChannel(channelId)` → `postsBlog(blogId)`, ключ `['posts', 'channel', channelId]` → `['posts', 'blog', blogId]`; `channelBySlug(slug)` → `blogBySlug(slug)`; `subscribedChannels()` → `subscribedBlogs()`.
2. Найти все импорты: `from '@/api/channels'` → `from '@/api/blogs'`; `from '@/types/channel'` → `from '@/types/blog'`; `from '@/lib/channel-constants'` → `from '@/lib/blog-constants'`. Заменить вызовы функций и типы (getChannelBySlug → getBlogBySlug, Channel → Blog и т.д.). Список файлов из дизайна и grep: CreateChannelPage, ChannelPage, ChannelPostEditor, ChannelInfoContent, ChannelInfoSheet, ChannelManageSheet, AppShellSecondPanel, PostsPage, PostsCatalogPage, PostDetailPage, PostCard, HubPage (если использует channels), ReportDialog/ChannelPage targetType.
3. Удалить старые файлы `channels.ts`, `channel.ts`, `channel-constants.ts`.

**Проверка:** Нет импортов из channels/channel/channel-constants; приложение собирается.

---

## Task 5: Роутинг — файлы роутов, пути, редиректы

**Зависимости:** Task 4 (импорты уже на blogs).

**Файлы:**
- `app/routes/$realm.community.channels.tsx` → `$realm.community.blogs.tsx`
- `app/routes/$realm.community.channels.create.tsx` → `$realm.community.blogs.create.tsx`
- `app/routes/$realm.community.channels.$slug.tsx` → `$realm.community.blogs.$slug.tsx`
- `src/components/app-shell/constants.ts` (PATH_TO_TITLE_KEY, getParentPath)
- Редирект: в layout или в корне маршрута blogs — при pathname match `/community/channels` или `/community/channels/*` делать navigate на `/community/blogs` или `/community/blogs/*` с replace.

**Шаги:**

1. Переименовать файлы роутов channels → blogs. Внутри файлов обновить импорты страниц (CreateChannelPage → CreateBlogPage, ChannelPage → BlogPage) — имена страниц поменяем в Task 9, пока можно оставить старые имена компонентов и только путь.
2. В `constants.ts`: пути `/community/channels/create`, `/community/channels/:slug` заменить на `/community/blogs/create`, `/community/blogs/:slug`. PATH_TO_TITLE_KEY: ключ для create — создать createBlog.title (или переиспользовать после переименования локалей). getParentPath: условия для channels заменить на blogs; родитель для `/community/blogs` — `/community/posts`.
3. Добавить клиентский редирект: в layout `_appshell` или в корневом компоненте роутов community при первом рендере проверять pathname; если совпадает с `/:realm/community/channels` или `/:realm/community/channels/*`, выполнить `navigate` на соответствующий путь с `blogs` и `replace: true`.
4. Обновить тесты в `constants.test.ts`: ожидания для getParentPath с путями blogs.

**Проверка:** Открытие `/it/community/blogs`, `/it/community/blogs/create`, `/it/community/blogs/my-blog` работает; открытие старых URL редиректит на новые.

---

## Task 6: Уведомления — тип blog_new_post и обработчики

**Зависимости:** Task 1 (в БД тип уже blog_new_post).

**Файлы:** `src/types/notification.ts`, `src/lib/notifications.ts`, `src/lib/notificationCategories.ts`, `src/locales/en.json`, `src/locales/ru.json`

**Шаги:**

1. `notification.ts`: в union NotificationType заменить `'channel_new_post'` на `'blog_new_post'`; в массиве NOTIFICATION_TYPES то же.
2. `notifications.ts`: во всех switch (type) заменить `case 'channel_new_post':` на `case 'blog_new_post':` (getNotificationIcon, formatNotificationMessage, getNotificationActionUrl, getNotificationActionLabelKey).
3. `notificationCategories.ts`: в массиве для постов заменить `'channel_new_post'` на `'blog_new_post'`.
4. Локали: ключ `notifications.messages.channelNewPost` → `notifications.messages.blogNewPost`; текст EN «published a new post in a channel you follow» → «…in a blog you follow», RU — «…в блоге, на который вы подписаны».

**Проверка:** Уведомление о новом посте отображается с текстом про «блог» и ведёт на пост.

---

## Task 7: Жалобы (Report) — targetType blog

**Зависимости:** нет.

**Файлы:** `src/components/ReportDialog.tsx`, `src/pages/ChannelPage.tsx` (и любой другой вызов ReportDialog с targetType channel), локали admin.reports.targetTypes

**Шаги:**

1. В ReportDialog: тип `ReportTargetType` — убрать `'channel'`, добавить `'blog'`.
2. Найти все места, где передаётся `targetType="channel"` (ChannelPage и др.), заменить на `targetType="blog"`.
3. В локалях: в `admin.reports.targetTypes` добавить ключ `blog` со значением «Блог» / «Blog»; при отображении списка типов целей жалобы использовать этот ключ. Если был ключ `channel` — оставить для обратной совместимости со старыми записями в БД или заменить на тот же текст «Блог».

**Проверка:** Открытие «Пожаловаться» на странице блога отправляет target_type = blog; в админке отображается «Блог».

---

## Task 8: Локали — createBlog, blog.*, posts.*, копирайт «блог»

**Зависимости:** нет (можно параллельно с другими).

**Файлы:** `src/locales/en.json`, `src/locales/ru.json`

**Шаги:**

1. Переименовать ключи: `createChannel` → `createBlog`, `channel` (объект для страницы блога) → `blog`. Внутри: title, nameLabel, slugPlaceholder, leaveChannel → leaveBlog, noPostsDescription, notFound, manage и т.д. Тексты: «Channel» → «Blog», «канал» → «блог» в контексте блогов.
2. Секция posts: feedPlaceholder, catalogNoResults, catalogEmptyDescription — заменить «channel»/«канал» на «blog»/«блог».
3. appShell.secondPanel.posts: при необходимости подправить подписи. В appShell.secondPanel.channels (если есть) переименовать в blogs и тексты.
4. Не трогать: «Discussion Channels», «Private communication channels», «Multi-channel», shareArticleDescription «channels» в смысле каналов распространения.

**Проверка:** Все экраны блогов и постов показывают «Блог»/«блог», без «Канал»/«канал» в этом контексте.

---

## Task 9: Компоненты и страницы — переименование и замена channel → blog

**Зависимости:** Task 4 (импорты уже blogs), Task 5 (роуты blogs), Task 8 (локали).

**Файлы:**
- Страницы: `CreateChannelPage.tsx` → `CreateBlogPage.tsx`, `ChannelPage.tsx` → `BlogPage.tsx`
- Компоненты: `ChannelPostEditor.tsx` → `BlogPostEditor.tsx`, `ChannelInfoContent.tsx` → `BlogInfoContent.tsx`, `ChannelInfoSheet.tsx` → `BlogInfoSheet.tsx`, `ChannelManageSheet.tsx` → `BlogManageSheet.tsx`
- Использования: PostCard, PostDetailPage, PostsCatalogPage, AppShellSecondPanel, ChannelInfoContent (share URL), любые ссылки на /channels/ заменить на /blogs/

**Шаги:**

1. Переименовать файлы страниц и компонентов (и обновить экспорты). В роутах обновить импорты на CreateBlogPage, BlogPage.
2. Внутри компонентов: props channelId → blogId, channel → blog; post.channel → post.blog, post.channel_id → post.blog_id; все ссылки `${communityBase}/channels/${slug}` → `${communityBase}/blogs/${slug}`; t('channel.*') → t('blog.*'), t('createChannel.*') → t('createBlog.*').
3. AppShellSecondPanel: данные getSubscribedChannels → getSubscribedBlogs, ссылки to=…/channels/… → …/blogs/….
4. PostCard, PostDetailPage, PostsCatalogPage, HubPage (если есть ссылки на каналы): заменить channel на blog, пути на /blogs/.

**Проверка:** Навигация по блогам, создание блога, публикация поста, подписка, отображение в ленте и в For You — всё через «блог» и пути /blogs/.

---

## Task 10: Документация и тесты

**Зависимости:** Task 9 выполнен.

**Файлы:**
- Документы: `docs/analysis-blogs-channels-telegram-audit.md`, `docs/NOTIFICATIONS_ACTIONS_AUDIT.md`, `docs/analysis-community-page-deep-dive.md`, `docs/APPSHELL_CURRENT_OVERVIEW.md`, `docs/plans/2026-02-right-panel-telegram-style-plan.md`, `docs/brainstorms/2026-02-23-blogs-channels-telegram-style-brainstorm.md`, при необходимости `todo.md`.
- Тесты: `src/components/app-shell/constants.test.ts`, `src/pages/PostsPage.test.tsx`, поиск по тестам «channel» (кроме RealtimeChannel, discussion).

**Шаги:**

1. В перечисленных документах заменить упоминания «канал»/channels в контексте блогов на «блог»/blogs. Не менять контекст «Discussion Channels».
2. constants.test.ts: обновить ожидания getParentPath для путей с blogs.
3. PostsPage.test.tsx: моки api/channels → api/blogs, имена функций и ключи (subscribedChannels → subscribedBlogs).
4. Запустить все тесты, исправить упавшие из-за переименования.
5. Пересборка проекта, проверка сгенерированных типов React Router (`.react-router/types/`).

**Проверка:** Тесты зелёные; документация консистентна; билд успешен.

---

## Сводка порядка выполнения

| # | Task | Зависимости |
|---|------|--------------|
| 1 | Миграция БД 057 | — |
| 2 | R2/upload | — |
| 3 | API blogs, типы, константы, posts.ts | 1 |
| 4 | Query keys и импорты | 3 |
| 5 | Роутинг и редиректы | 4 |
| 6 | Уведомления blog_new_post | 1 |
| 7 | Report targetType blog | — |
| 8 | Локали | — |
| 9 | Компоненты и страницы | 4, 5, 8 |
| 10 | Документация и тесты | 9 |

Задачи 2, 6, 7, 8 можно выполнять параллельно после Task 1. Task 3 и 4 — строго после 1. Task 5 и 9 — после 4 (и для 9 желательно после 5 и 8).
