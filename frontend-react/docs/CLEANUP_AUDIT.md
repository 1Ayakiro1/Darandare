# Аудит: устаревший код и мусор (Darandare-web)

Дата: 2025-02-19

## 1. Критично: устаревшие упоминания KeystoneJS / GraphQL / старого бэкенда

| Место | Проблема | Рекомендация |
|-------|----------|--------------|
| **.env.example** | Секция "Backend API" с `VITE_API_BASE_URL`, комментарии про KeystoneJS и порт 1337 | Заменить на Supabase: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Удалить или пометить устаревшим `VITE_API_BASE_URL`. |
| **env.example** | Та же секция Keystone + дублирование с .env.example | Привести к одному виду с .env.example (Supabase + R2). |
| **vite-env.d.ts** | Объявлен только `VITE_API_BASE_URL`, нет `VITE_SUPABASE_*` | Добавить `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`; `VITE_API_BASE_URL` сделать опциональным. |
| **src/lib/axios.ts** | Комментарии про KeystoneJS, прокси на 1337, `baseURL` для удалённого бэкенда | Оставить только экспорт `getTokenFromCookie`, `deleteTokenCookie`, `cancelAllRequests` или вынести их в `lib/authCookies.ts` и убрать зависимость axios (см. ниже). |

---

## 2. Axios и cookie-хелперы

- **Факт:** Все API идут через Supabase (`@/lib/supabase`). Экземпляр `axios` (apiClient) **нигде не импортируется** для запросов.
- **Использование:** Из `@/lib/axios` используется только:
  - `getTokenFromCookie`
  - `deleteTokenCookie`
  - `cancelAllRequests`  
  в `stores/authStore.ts` (логаут и инициализация по cookie).
- **Рекомендация:**
  1. Вынести эти три функции в отдельный модуль, например `lib/authCookies.ts` (без axios).
  2. В `authStore` импортировать из `authCookies.ts`.
  3. Удалить или сильно упростить `lib/axios.ts`; при необходимости удалить зависимость `axios` из `package.json`.

---

## 3. Мок-данные и неиспользуемые файлы

| Файл | Статус | Рекомендация |
|------|--------|--------------|
| **src/data/mockProfileData.tsx** | Нигде не импортируется (ProfilePage уже на реальном API) | Удалить. |
| **src/data/mockSections.ts** | Импорт закомментирован в HomePage; используется только в комментариях | Оставить только если планируется снова использовать; иначе удалить или оставить как явный "legacy mock". |
| **src/data/friendsMockData.ts** | Используется в `FriendsSheet.tsx` | Оставить до появления реального API друзей. |
| **src/data/feedbackMockData.ts** | Используется в `FeedbackPage.tsx` | Оставить до замены на API. |
| **src/pages/PROFILE_PAGE_REBUILD.md** | Упоминает несуществующий `@/data/mockProfileClans` | Убрать ссылку на mockProfileClans или обновить документ. |

---

## 4. Мёртвый код в EditArticlePage (публикация)

- В обработчике публикации статьи реально используется **BlockNote**: `contentPayload = { format: 'blocknote', blocks }`.
- При этом в коде остаётся большой блок «legacy»:
  - `finalContentJSON` / `normalizedContentJSON` заданы как пустой `{ type: 'doc', content: [] }`;
  - функция `_legacy_convertProseMirrorToSlate` и заполнение `contentDocument` / `keystoneContent` **никогда не используются** для сохранения (payload идёт из `blocks`);
  - логи с `keystoneContent` и комментарии про KeystoneJS/GraphQL устарели.
- **Рекомендация:** Удалить весь мёртвый путь ProseMirror → Slate и переменные `keystoneContent`/`contentDocument`/`convertProseMirrorToSlate`, упростить проверки и логи; оставить только путь BlockNote → `contentPayload`.

---

## 5. Обработка RateLimitError в страницах

- `RateLimitError` создаётся только в `lib/axios.ts` (перехватчики axios).
- Все запросы к данным идут через Supabase, **не через axios**, поэтому Supabase-ошибки не будут экземплярами `RateLimitError`.
- **Вывод:** Вызовы `handleRateLimitError(error)` в ArticlePage, DraftsPage, ReadingListPage, ProfilePage, NotificationsPage по факту не срабатывают для текущего API.
- **Рекомендация:** Либо удалить эти проверки как мёртвый код, либо оставить на будущее, если планируется централизованный rate-limit (например, в Supabase Edge Functions) и проброс такого типа ошибки.

---

## 6. Прочее

- **DevelopmentBanner:** Используется на FeedbackPage и DashboardPage; в коде помечен «удалить перед production» — оставить до явного решения по продакшену.
- **InDevelopmentPage:** Используется для маршрутов /explore, /networking, /courses, /developers, /friends, /help — задумка, не мусор.
- **Комментарии "TODO: Заменить на GraphQL"** в `data/*` — устарели (бэкенд уже Supabase); заменить формулировки на «заменить на Supabase/API».
- **Локали (en/ru):** Строки с "TODO" в описаниях настроек — оставить до реализации бэкенда настроек.

---

## 7. Дублирование env-файлов

- Есть **.env.example** и **env.example** (с R2). В README указаны оба. Имеет смысл оставить один основной шаблон (например `.env.example`) с секциями Supabase, R2, Turnstile и т.д., а второй помечать как альтернативный или объединить.

---

## Чек-лист выполненных / рекомендуемых действий

- [x] Обновить `.env.example` и при необходимости `env.example` под Supabase; убрать Keystone/1337.
- [x] В `vite-env.d.ts` добавить `VITE_SUPABASE_*`, сделать `VITE_API_BASE_URL` опциональным.
- [x] Вынести cookie/request-хелперы из axios в `lib/authCookies.ts`, переключить authStore, затем упростить или удалить axios.
- [x] Удалить `src/data/mockProfileData.tsx`.
- [x] Обновить `PROFILE_PAGE_REBUILD.md` (убрать ссылку на mockProfileClans).
- [x] Упростить обработчик публикации в EditArticlePage: удалить мёртвый путь ProseMirror/Slate и устаревшие комментарии/логи.
- [x] Оставлены проверки `handleRateLimitError` в страницах на будущее (429 с бэкенда).
- [x] Заменить в комментариях «GraphQL/Keystone» на «Supabase/API» в `data/*` и в api-файлах (где остались пометки «замена для *-graphql»).
- [x] Удалены неиспользуемые файлы (раздел 8.1): MeshGradient.tsx, rateLimiter.ts, editorStore.ts, types/courses.ts, types/networking.ts. Тип `RequestType` перенесён в `lib/errors.ts`.
- [x] Удалены битые импорты `AppearanceOptionCard` из ThemeBuilderModal и AppearanceSettings (компонент не создавали).
- [x] Проверки ошибок переведены на `getHttpStatus()` из `@/lib/errors` в App.tsx, HomePage, ArticlePage, CreateArticlePage, EditArticlePage (retry и UI).

---

## 8. Повторное сканирование: неиспользуемые файлы, типы и код

Ниже — список того, что не используется или используется только частично (можно удалить или оставить «на будущее» по желанию).

### 8.1 Неиспользуемые файлы / модули (удалены 2025-02-19)

| Что | Статус |
|-----|--------|
| **src/components/MeshGradient.tsx** | Удалён. |
| **src/lib/rateLimiter.ts** | Удалён; тип `RequestType` перенесён в `lib/errors.ts`. |
| **src/stores/editorStore.ts** | Удалён. |
| **src/types/courses.ts** | Удалён. |
| **src/types/networking.ts** | Удалён. |

### 8.2 Отсутствующий компонент (исправлено)

| Где импортировалось | Решение |
|---------------------|---------|
| **ThemeBuilderModal.tsx**, **AppearanceSettings.tsx** | Импорты `AppearanceOptionCard` удалены (компонент в JSX не использовался). |

### 8.3 Проверки ошибок (исправлено / оставлено)

| Место | Статус |
|-------|--------|
| **Обработки статуса ошибки** в App.tsx, HomePage, ArticlePage, CreateArticlePage, EditArticlePage | Везде используется `getHttpStatus(error)` из `@/lib/errors` (поддержка и axios-style `response.status`, и fetch-style `error.status`). |
| **Проверки `handleRateLimitError` / `instanceof RateLimitError`** в пяти страницах | Оставлены на будущее (при появлении 429 с бэкенда). |

### 8.4 Используется (для справки)

- **lib/errors.ts** — используется (`RateLimitError`, `RequestType`, `getHttpStatus`).
- **data/mockSections.ts** — импорт в HomePage закомментирован; используется в DashboardPage (CoursesWidget, NetworkingWidget и др.) и в комментариях; при желании можно позже вынести типы в `types/` и оставить только данные.
- Все перечисленные в разделе 3 **data/friendsMockData**, **data/feedbackMockData** — используются.
- Все **hooks** (useDocumentTitle, useAdminStats, useTauriDeepLink, usePullToRefresh, useHaptic) — используются.
- **api/admin.ts** и **api/adminPanel.ts** — оба используются (подписки и общий админ-API).
- **theme/** и **pages/create-edit/** — используются.
