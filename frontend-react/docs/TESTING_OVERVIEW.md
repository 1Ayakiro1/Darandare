# Обзор тестов: что есть и чего не хватает

Простой список без лишней теории — что именно проверяют текущие тесты и чего пока нет.

---

## Что такое эти тесты

Это **автоматические проверки**: скрипт запускает код и смотрит, совпадает ли результат с ожиданием. Запуск: `npm run test` или `npm run test:run`. Бэкенд (Supabase) в тестах **не вызывается** — он подменён «подделкой» (моком), чтобы тесты работали без сети и без базы.

---

## Что делают существующие тесты (по файлам)

### Утилиты и константы (lib)

| Файл | Что проверяют |
|------|----------------|
| **utils.test.ts** | `cn()` — склеивание CSS-классов и tailwind-merge (конфликт `p-4` и `p-2` → остаётся `p-2`). `stripHtml()` — выкидывает теги, `<script>`, `<style>`, лишние пробелы. |
| **notifications.test.ts** | Хелперы уведомлений: `getNotificationIcon`, `formatNotificationMessage`, `getNotificationCategory`, `getNotificationNavigationPath`, `getNotificationActionLabelKey` — типы, сообщения, пути, категории по дате. |
| **errors.test.ts** | Доставание кода HTTP из объекта ошибки (`getHttpStatus`). Класс `RateLimitError` — имя, текст сообщения, поля `waitTime` / `type`. |
| **getErrorMessage.test.ts** | Как из разных видов ошибки (null, строка, объект с `message`, объект с `response.data.error.message`) получается одна строка для показа пользователю. |
| **sanitize.test.ts** | Санитизация HTML: безопасные теги остаются, `<script>` и опасные атрибуты (`onerror` и т.п.) вырезаются. |
| **gamification.test.ts** | Расчёт уровней: сколько XP нужно для уровня 1, 2, 5; при заданном XP — какой уровень и «сколько в текущий уровень». Формат даты «сегодня» (YYYY-MM-DD). |
| **constants.test.ts** | Значения `MOBILE_BREAKPOINT` и `TABLET_BREAKPOINT` — что это строки медиа-запросов. |
| **r2-url-helper.test.ts** | `normalizeR2Url` и `isR2Url` — обработка null/пустых строк, определение R2-URL по домену (без реального запроса в сеть). |
| **queryConstants.test.ts** | Константы кэша (staleTime, gcTime) и фабрики ключей запросов (articles, article(id), posts, hubs и т.д.) — что ключи строятся с нужными параметрами. |

### Сторы (Zustand)

| Файл | Что проверяют |
|------|----------------|
| **themeStore.test.ts** | Вызов `setTheme('dark')` → в сторе theme и resolvedTheme становятся `dark`. `setAccent`, `setRadius` — обновление и (для radius) ограничение значения. Утилиты темы замоканы, реальное применение темы не проверяется. |
| **blocknoteEditorSettingsStore.test.ts** | Проверка орфографии, панель форматирования, панель ссылок, боковое меню, сброс настроек — всё сохраняется и читается из стора. |

### Хуки

| Файл | Что проверяют |
|------|----------------|
| **useDocumentTitle.test.tsx** | При передаче заголовка в хук — `document.title` меняется (в т.ч. формат «Page \| Darandare»), при размонтировании — восстанавливается. |
| **useTranslation.test.tsx** | Хук возвращает функцию `t` и язык; `t('ключ')` отдаёт строку по ключу (при моке стора переводов). |
| **useRateLimitHandler.test.tsx** | Если в ошибку передать `RateLimitError` — хук возвращает true и показывается toast; для обычной ошибки — false, без toast. |

### API (с моком Supabase — без реального бэкенда)

| Файл | Что проверяют |
|------|----------------|
| **api/__tests__/articles.test.ts** | При «ответе» от мока Supabase с фиктивной статьёй — `getArticle()` возвращает объект с нужными полями и статусом `published`. Функция `transformArticle` переводит сырую строку из БД в тип `Article`. Проверка: `createArticle`/`updateArticle` шлют в бэкенд нужные данные (hubIds и т.д.). |
| **api/__tests__/auth.test.ts** | Когда мок «нет пользователя» — `getCurrentUser()` возвращает null. |
| **api/__tests__/bookmarks.test.ts** | `toggleBookmark` вызывает RPC `toggle_bookmark` с `p_article_id` и `p_user_id`. `getBookmarks`, `isBookmarked`, `getBookmarksCount` — только моки, без реального бэкенда. |
| **api/__tests__/follow.test.ts** | `followUser`/`unfollowUser` вызывают RPC `toggle_follow` с `p_follower_id` и `p_following_id`. Валидация UUID. |
| **api/__tests__/drafts.test.ts** | `createDraft`/`updateDraft`/`deleteDraft` — проверка payload (insert/update/delete с нужными полями). |
| **api/__tests__/comments.test.ts** | `getArticleComments`, `createComment` (payload в insert), `reactToComment` (RPC `toggle_comment_reaction` с `p_comment_id`, `p_user_id`, `p_reaction`). |
| **api/__tests__/notifications.test.ts** | `getNotifications`, `getUnreadCount`, `markAsRead`/`markAllAsRead` — проверка payload при update. `deleteNotification` — вызов delete с `id` и `user_id`. |
| **api/__tests__/profile.test.ts** | `getUserProfileMinimal`, `getUserProfile` — ответ от мока, без реального бэкенда. |

### AppShell (layout)

| Файл | Что проверяют |
|------|----------------|
| **app-shell/layoutPhaseConfig.test.ts** | `getLayoutPhase(viewportWidth)` — фаза на границах 1024, 1280, 1440, 1680, 1920; `isRightPanelInFlow(phase, hasContent, rightPanelOpen)` — false без контента, true для desktopXl/desktopXxl при контенте, иначе по rightPanelOpen; `getPhaseTokens(phase)` — токены по фазам (ширины панелей, minMainContentWidth). |
| **app-shell/computePanelLayout.test.ts** | При `rightPanelInFlow: false` — правая панель 0, main = viewport − rail − left; при `rightPanelInFlow: true` — ширины в min/max, mainContentWidth ≥ minMainContentWidth (сначала ужимается правая, потом левая панель), граничные кейсы. |

### Компоненты интерфейса

| Файл | Что проверяют |
|------|----------------|
| **ui/button.test.tsx** | Кнопка рендерит текст, по клику вызывается переданный обработчик; при `disabled` клик не вызывается; вариант `destructive` даёт нужный класс. a11y: кнопка с `aria-label` находится по доступному имени. |
| **ui/card.test.tsx** | Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter рендерятся и содержат переданный контент. |
| **ui/badge.test.tsx** | Badge рендерит детей и вариант `destructive` даёт нужный класс. |
| **ui/skeleton.test.tsx** | Skeleton рендерится и имеет класс анимации (pulse). |
| **ArticleCardSkeleton.test.tsx** | Скелетон карточки статьи рендерится без падения и содержит карточку с плейсхолдерами. |
| **ArticleCard.test.tsx** | При передаче статьи (объект с title, author, tags) на экране отображаются заголовок, имя автора и теги. API и переводы замоканы. |

### Страницы

| Файл | Что проверяют |
|------|----------------|
| **pages/AuthPage.test.tsx** | Рендер формы входа: заголовок, кнопки провайдеров. a11y: кнопка «Continue with Google» имеет доступное имя (aria-label). |
| **pages/NotificationsPage.test.tsx** | Рендер страницы уведомлений: заголовок inbox, список (один элемент из мока), кнопка «Отметить прочитанным» с aria-label; по клику вызывается мутация markAsRead с id уведомления. |

### E2E (Playwright)

| Файл | Что проверяют |
|------|----------------|
| **e2e/smoke.spec.ts** | Главная загружается, есть app shell. Страница `/auth` загружается и отображается кнопка входа (Google). |

---

## Что сделано по пунктам «чего не хватало»

- **Реальных запросов к бэкенду нет** — везде только моки (так и задумано для unit/component тестов).
- **Проверка отправки данных на бэкенд** — добавлена: в тестах API проверяется, что при вызове функции в RPC/insert/update уходят нужные параметры (bookmarks, follow, drafts, comments, notifications, articles).
- **Страницы целиком** — добавлен тест AuthPage (форма входа, кнопки).
- **Формы** — базовая проверка AuthPage (рендер, a11y). Тесты форм настроек/создания поста можно добавить по тому же шаблону.
- **E2E** — добавлен сценарий: открытие `/auth`, проверка видимости кнопки входа. Полный сценарий «логин → действие → проверка в UI» требует тестового пользователя/окружения.
- **Доступность (a11y)** — проверки через RTL: `getByRole('button', { name: ... })`, `aria-label` в Button и AuthPage.
- **Другие API-модули** — добавлены тесты с моками для bookmarks, follow, drafts, comments, notifications, profile.

## Что по-прежнему можно добавить

- Тесты остальных API-модулей (posts, discussions, hubs, collections, gamification и т.д.) по тому же формату (мок + проверка payload).
- Тесты страниц настроек и создания/редактирования поста (форма → вызов API с нужными данными).
- E2E с авторизованным пользователем (логин → действие → проверка в UI).
- Глубокие a11y-проверки (например axe-core) при необходимости.

---

## Как запускать

- **Все тесты разом:** `npm run test:run`
- **В watch-режиме (перезапуск при сохранении файлов):** `npm run test`
- **Только один файл:** `npm run test -- src/lib/utils.test.ts`

После запуска в консоли будет видно: сколько тестов прошло (passed) и сколько упало (failed).

- **Unit/API/component:** `npm run test:run`
- **E2E:** `npm run test:e2e` (Playwright)
