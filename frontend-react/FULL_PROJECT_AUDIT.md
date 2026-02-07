# Полный аудит проекта Aetheris-web

**Дата:** 2026-02-07  
**Источники:** анализ исходного кода (`frontend-react/src`), Supabase MCP (security advisors, SQL-запросы к pg_tables, pg_policies, pg_proc, pg_indexes).

---

## Оглавление

1. [Сводка](#сводка)
2. [CRITICAL — Немедленно исправить](#critical)
3. [HIGH — Исправить на этой неделе](#high)
4. [MEDIUM — Исправить в ближайший спринт](#medium)
5. [LOW — Технический долг](#low)
6. [Supabase: детальный анализ](#supabase)
7. [План исправлений](#план-исправлений)

---

## Сводка

| Уровень | Количество | Категории |
|---------|-----------|-----------|
| **CRITICAL** | **3** | Секретные ключи в клиентском бандле, секреты в git-истории, XSS |
| **HIGH** | **8** | RLS отключён, нет auth-guard на маршрутах, нет DOMPurify, search_path функций, проблемы бандла |
| **MEDIUM** | **12** | Логи в продакшне, user в localStorage, as any, кэширование, политики RLS, Auth |
| **LOW** | **7** | Устаревшие зависимости, мелкие утечки, dead code |

**Итого: 30 пунктов.**

---

## CRITICAL

### C1. R2 секретный ключ в клиентском JS-бандле

**Файл:** `src/lib/r2-upload.ts:15-17`

```typescript
const r2S3Endpoint = import.meta.env.VITE_R2_S3_ENDPOINT;
const r2AccessKeyId = import.meta.env.VITE_R2_ACCESS_KEY_ID;
const r2SecretAccessKey = import.meta.env.VITE_R2_SECRET_ACCESS_KEY;
```

**Риск:** Все переменные с префиксом `VITE_` попадают в клиентский бандл. Любой пользователь может:
- Прочитать/удалить любой файл из R2-бакета
- Загрузить вредоносные файлы
- Израсходовать бюджет Cloudflare

**Решение:**
1. **Немедленно ротировать** R2 access key и secret key в Cloudflare Dashboard.
2. Создать Supabase Edge Function для загрузки файлов (подписанные URL генерируются на сервере).
3. Удалить `VITE_R2_ACCESS_KEY_ID` и `VITE_R2_SECRET_ACCESS_KEY` из `.env` и из клиентского кода.
4. В Edge Function хранить ключи через Supabase Secrets.

---

### C2. Секреты в git-истории

**Коммит:** `6417916` содержит `.env` с реальными ключами:
- `VITE_R2_ACCESS_KEY_ID=90e2fda...`
- `VITE_R2_SECRET_ACCESS_KEY=1c4ed92...`
- `VITE_SUPABASE_URL=...`
- `VITE_SUPABASE_ANON_KEY=eyJhbG...`

**Риск:** Даже если `.env` сейчас в `.gitignore`, кто угодно с доступом к репозиторию может извлечь ключи из истории.

**Решение:**
1. Ротировать все скомпрометированные ключи.
2. Очистить git-историю: `bfg --delete-files .env && git reflog expire --expire=now --all && git gc --prune=now --aggressive`.
3. Добавить pre-commit hook для проверки секретов (например, `detect-secrets` или `gitleaks`).

---

### C3. XSS через dangerouslySetInnerHTML без санитизации

**Файлы:**
- `pages/ArticlePage.tsx:2963` — `dangerouslySetInnerHTML={{ __html: article.content }}`
- `pages/EditArticlePage.tsx:3570` — `dangerouslySetInnerHTML={{ __html: content }}`
- `pages/CreateArticlePage.tsx:4304` — `dangerouslySetInnerHTML={{ __html: content }}`

**Риск:** Stored XSS — самый опасный тип. Контент статей хранится в БД и рендерится всем пользователям без санитизации. Если злоумышленник вставит `<script>` через API или обход TipTap, скрипт выполнится у каждого читателя.

**Решение:**
1. `npm install dompurify @types/dompurify`
2. Создать утилиту `src/lib/sanitize.ts`:
```typescript
import DOMPurify from 'dompurify';
export const sanitizeHtml = (html: string) => DOMPurify.sanitize(html, {
  ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'details', 'summary', 'u', 's', 'sub', 'sup', 'span', 'div', 'figure', 'figcaption'],
  ALLOWED_ATTR: ['href', 'src', 'alt', 'class', 'style', 'target', 'rel', 'width', 'height', 'id', 'data-*'],
});
```
3. Использовать: `dangerouslySetInnerHTML={{ __html: sanitizeHtml(article.content) }}`

---

## HIGH

### H1. RLS отключён на 7 таблицах (Supabase)

| Таблица | Политики есть? | RLS включён? |
|---------|---------------|-------------|
| `comments` | Да (4 политики) | **Нет** |
| `profiles` | Да (4 политики) | **Нет** |
| `follows` | Нет | **Нет** |
| `notifications` | Нет | **Нет** |
| `trending_articles_snapshot` | Нет | **Нет** |
| `trending_authors_snapshot` | Нет | **Нет** |
| `image_uploads` | Нет | **Нет** |

**Риск:** Через PostgREST API любой с anon key может читать/писать все строки этих таблиц. Уведомления и профили других пользователей полностью доступны.

**Решение (миграция):**

```sql
-- Шаг 1: Включить RLS на таблицах с готовыми политиками
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Шаг 2: Включить RLS и добавить политики для остальных
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "follows_select_public" ON public.follows FOR SELECT USING (true);
CREATE POLICY "follows_insert_self" ON public.follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "follows_delete_self" ON public.follows FOR DELETE USING (auth.uid() = follower_id);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications_select_own" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "notifications_delete_own" ON public.notifications FOR DELETE USING (auth.uid() = user_id);
-- INSERT для notifications должен быть через SECURITY DEFINER функции (триггеры)

ALTER TABLE public.trending_articles_snapshot ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trending_articles_select_public" ON public.trending_articles_snapshot FOR SELECT USING (true);
-- INSERT/UPDATE/DELETE только через service_role (cron/edge function)

ALTER TABLE public.trending_authors_snapshot ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trending_authors_select_public" ON public.trending_authors_snapshot FOR SELECT USING (true);

ALTER TABLE public.image_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "image_uploads_select_own" ON public.image_uploads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "image_uploads_insert_own" ON public.image_uploads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "image_uploads_delete_own" ON public.image_uploads FOR DELETE USING (auth.uid() = user_id);
```

**Важно для profiles:** текущая политика `profiles_select_public` ограничена ролью `authenticated` и проверяет `auth.uid() = id`. Это значит, что **даже залогиненный пользователь видит только свой профиль**. Для публичного форума нужна политика:
```sql
CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT USING (true);
```

---

### H2. Нет auth-guard на маршрутах

**Файл:** `src/App.tsx:170-185`

Маршруты `/create`, `/edit/:id`, `/settings/*`, `/drafts`, `/notifications`, `/dashboard`, `/collections/create` не защищены. Незалогиненный пользователь видит UI страницы (хотя API-вызовы упадут).

**Решение:** Создать `ProtectedRoute` компонент и обернуть все маршруты, требующие авторизации.

---

### H3. search_path не задан у 28 функций (Supabase)

**Список (все в схеме `public`):**

| Функция | security_definer |
|---------|-----------------|
| `calculate_read_time` | Нет |
| `collection_likes_count_sync` | Нет |
| `collection_saves_count_sync` | Нет |
| `collections_after_insert_add_owner` | **Да** |
| `collections_updated_at` | Нет |
| `create_article_like_notification` | Нет |
| `create_article_published_notification` | Нет |
| `create_comment_like_notification` | Нет |
| `create_comment_notification` | Нет |
| `create_follow_notification` | Нет |
| `create_user_profile` | **Да** |
| `fill_article_defaults` | Нет |
| `get_article_with_details` (3 перегрузки) | **Да** |
| `handle_user_update` | **Да** |
| `increment_article_views` | **Да** |
| `recount_comment_reactions` | Нет |
| `refresh_trending_snapshots` | **Да** |
| `search_articles` | Нет |
| `set_comment_reaction` | **Да** |
| `set_updated_at` | Нет |
| `sync_article_reaction_counts` | Нет |
| `sync_comment_reaction_counts` | Нет |
| `toggle_article_reaction` | **Да** |
| `toggle_bookmark` | **Да** |
| `toggle_follow` | **Да** |
| `update_article_reaction_counts` | Нет |
| `update_article_read_time` | **Да** |
| `update_comment_reaction_counts` | Нет |
| `update_followers_count` | Нет |
| `update_updated_at_column` | Нет |
| `user_gamification_updated_at` | Нет |

**Риск:** Особенно опасно для функций с `SECURITY DEFINER` (выполняются от имени владельца). Без фиксированного `search_path` злоумышленник может подменить объекты через свою схему.

**Решение (одна миграция):**
```sql
ALTER FUNCTION public.calculate_read_time() SET search_path = public;
ALTER FUNCTION public.collection_likes_count_sync() SET search_path = public;
-- ... (по аналогии для всех 28 функций)
```

---

### H4. WITH CHECK (true) на UPDATE-политиках (Supabase)

| Таблица | Политика | USING (ограничивает чтение) | WITH CHECK |
|---------|----------|---------------------------|------------|
| `collection_articles` | `collection_articles_update` | Проверяет роль в collection_members | **true** |
| `collection_members` | `collection_members_update` | Проверяет владельца коллекции | **true** |
| `collections` | `collections_update_members` | Проверяет владельца или роль | **true** |

**Риск:** Пользователь, прошедший USING-проверку, может записать в строку **любые значения** (например, сменить `owner_id` на себя).

**Решение:** Заменить `WITH CHECK (true)` на выражение, повторяющее или усиливающее USING.

---

### H5. AWS SDK (~200KB+) в клиентском бандле

**Файл:** `src/lib/r2-upload.ts:5-6`

```typescript
import { S3Client, PutObjectCommand, ... } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
```

**Риск:** Весь AWS SDK загружается клиентом. Кроме размера (~200KB gzipped), это ещё и выставляет структуру загрузки файлов.

**Решение:** Перенести загрузку в Edge Function (решает и C1, и H5 одновременно).

---

### H6. Нет ErrorBoundary

Ни один маршрут не обёрнут в ErrorBoundary. Любая ошибка рендеринга — белый экран.

**Решение:** Создать `ErrorBoundary` компонент и обернуть каждый lazy-loaded маршрут.

---

### H7. Тяжёлые страницы не lazy-loaded

| Страница | Строк | Загрузка |
|----------|-------|----------|
| `ArticlePage` | 3,479 | **Eager** |
| `HomePage` | 1,807 | **Eager** |
| `ProfilePage` | 1,224 | **Eager** |
| `TrendingPage` | 639 | **Eager** |
| `NotificationsPage` | 685 | **Eager** |

**Влияние:** ~6,500 строк кода в начальном бандле. Пользователь на `/auth` загружает весь HomePage + ArticlePage.

**Решение:** Перевести на `React.lazy()`.

---

### H8. Нет React.memo ни на одном компоненте

В проекте **0** использований `React.memo`. Компоненты `ArticleCard`, `ArticleCardSquare`, `ArticleCardLine` рендерятся в `.map()` (26+ циклов на HomePage).

**Решение:** Обернуть карточки статей и тяжёлые компоненты в `React.memo`.

---

## MEDIUM

### M1. Логи ошибок в продакшне

`src/lib/logger.ts` — `console.error()` и `console.warn()` выводятся всегда, включая детали Supabase-ошибок.

**Решение:** В production отправлять в Sentry/PostHog, не в консоль.

---

### M2. Прямые console.log вне logger

~25 вызовов `console.log` напрямую: `ArticleContent.tsx`, `CreateArticlePage.tsx`, `slate-to-html.ts`, `comments.ts`.

**Решение:** Заменить на `logger.debug()`.

---

### M3. User-объект целиком в localStorage

`src/stores/authStore.ts:21` — `localStorage.setItem('auth.user', JSON.stringify(user))` хранит email, uuid, role.

**Решение:** Хранить только `userId`, остальное запрашивать из Supabase session.

---

### M4. Auth state из localStorage без проверки

`src/stores/authStore.ts:43-58` — `isAuthenticated: true` ставится из localStorage до проверки сессии в Supabase.

**Решение:** Не ставить `isAuthenticated: true` до `initialize()`.

---

### M5. Open redirect на auth-странице

`src/pages/AuthPage.tsx:132` — `sessionStorage.setItem('auth_redirect', redirectTarget)` без валидации.

**Решение:** Проверять, что `redirectTarget` начинается с `/` и не содержит `//`.

---

### M6. ProfilePage: staleTime: 0, gcTime: 0

`src/pages/ProfilePage.tsx:514-515` — профиль никогда не кэшируется, каждый mount = новый запрос.

**Решение:** `staleTime: 2 * 60 * 1000`, `gcTime: 10 * 60 * 1000`.

---

### M7. DraftsPage поллинг каждые 10 секунд

`src/pages/DraftsPage.tsx:97` — `refetchInterval: 10 * 1000`.

**Решение:** Увеличить до 60 секунд или использовать Supabase Realtime.

---

### M8. ~80 использований `as any`

Основные файлы: `ArticlePage.tsx` (20+), `ArticleCard*.tsx` (23), `CreateArticlePage.tsx` (12), `profile.ts` (15).

**Решение:** Обновить тип `Article` и создать `normalizeArticle()` утилиту.

---

### M9. Комментарии и профиль: нет входной валидации

`src/api/comments.ts:163`, `src/api/profile.ts:477` — данные отправляются в Supabase без проверки длины, формата.

**Решение:** Добавить валидацию на клиенте (+ constraints в БД как второй слой).

---

### M10. Mock-данные в продакшн-бандле

| Файл | Строк |
|------|-------|
| `data/mockSections.ts` | 2,638 |
| `data/friendsMockData.ts` | 495 |
| `data/feedbackMockData.ts` | 484 |
| `data/mockProfileData.tsx` | 216 |
| **Итого** | **3,833** (~100KB+) |

**Решение:** Гейтировать за `import.meta.env.DEV` или использовать MSW.

---

### M11. Тема-пресеты: 7,800 строк загружаются eagerly

`theme/surfacePresets.ts` (4,964) + `theme/accentPresets.ts` (2,804) — загружаются при старте.

**Решение:** Lazy-load при открытии настроек.

---

### M12. Leaked Password Protection отключена (Supabase Auth)

Supabase Auth не проверяет пароли по HaveIBeenPwned.

**Решение:** Включить в Dashboard: Authentication → Settings → Password Protection.

---

## LOW

### L1. Устаревший ESLint (v8) и @typescript-eslint (v6)
### L2. gsap в dependencies, но нигде не импортируется (~30KB dead)
### L3. express в dependencies вместо devDependencies
### L4. axios — можно заменить на fetch
### L5. Legacy `src/lib/axios.ts` — мёртвый код с auth-логикой
### L6. 11 `@ts-expect-error` (в основном TipTap types)
### L7. `<img>` без `loading="lazy"` и без `width`/`height` (EditProfileModal, AuthPage GIF)

---

## Supabase: детальный анализ

### Таблицы и RLS

| Таблица | RLS | Кол-во политик | Статус |
|---------|-----|---------------|--------|
| article_reactions | ✅ | 2 | OK |
| articles | ✅ | 4 | OK |
| bookmarks | ✅ | 3 | OK |
| collection_articles | ✅ | 4 | ⚠️ WITH CHECK(true) на UPDATE |
| collection_likes | ✅ | 3 | OK |
| collection_members | ✅ | 4 | ⚠️ WITH CHECK(true) на UPDATE |
| collection_saves | ✅ | 3 | OK |
| collections | ✅ | 4 | ⚠️ WITH CHECK(true) на UPDATE |
| comment_reactions | ✅ | 4 | OK (дубли политик — можно почистить) |
| **comments** | **❌** | 4 (неактивны!) | **CRITICAL** |
| drafts | ✅ | 4 | OK |
| **follows** | **❌** | 0 | **CRITICAL** |
| **image_uploads** | **❌** | 0 | **CRITICAL** |
| **notifications** | **❌** | 0 | **CRITICAL** |
| **profiles** | **❌** | 4 (неактивны!) | **CRITICAL** |
| **trending_articles_snapshot** | **❌** | 0 | **HIGH** (read-only, но всё равно) |
| **trending_authors_snapshot** | **❌** | 0 | **HIGH** (read-only, но всё равно) |
| user_article_views | ✅ | 2 | OK |
| user_gamification | ✅ | 3 | OK |

### Индексы

Покрытие индексами **хорошее**:
- `articles`: author_id, created_at DESC, slug (unique), category, read_time_minutes.
- `comments`: article_id, author_id.
- `follows`: (follower_id, following_id) unique — **но нет отдельного индекса на `following_id`** для запросов «кто подписан на меня».
- `notifications`: user_id, user_id WHERE is_read=false.
- `collections`: owner_id, created_at DESC, likes_count DESC, saves_count DESC, invite_token.

**Рекомендуемые индексы:**
```sql
-- Для запроса «подписчики пользователя X»
CREATE INDEX idx_follows_following ON public.follows(following_id);

-- Для запроса «уведомления пользователя, отсортированные по дате»
CREATE INDEX idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
```

### Функции: SECURITY DEFINER без search_path

**Особо опасные** (SECURITY DEFINER + search_path NOT SET):

| Функция | Что делает |
|---------|-----------|
| `collections_after_insert_add_owner` | Автоматически добавляет owner при создании коллекции |
| `create_user_profile` | Создаёт профиль при регистрации |
| `get_article_with_details` (3 сигнатуры) | Получает статью с деталями |
| `handle_user_update` | Обрабатывает обновление пользователя |
| `increment_article_views` | Считает просмотры |
| `refresh_trending_snapshots` | Обновляет тренды |
| `set_comment_reaction` | Ставит реакцию на комментарий |
| `toggle_article_reaction` | Ставит реакцию на статью |
| `toggle_bookmark` | Сохраняет/удаляет закладку |
| `toggle_follow` | Подписка/отписка |
| `update_article_read_time` | Обновляет время чтения |

**Уже исправлены** (search_path задан):
- `collection_join_by_token`
- `toggle_collection_like`
- `toggle_collection_save`
- `user_is_collection_member`

### Дублирующиеся политики

Таблица `comment_reactions` имеет 4 политики, из которых 2 пары дублируют друг друга:
- `Users can manage own comment reactions` (ALL, uid=user_id) и `comment_reactions_mutate_owner` (ALL, uid=user_id) — одно и то же.
- `Users can view all comment reactions` (SELECT, true) и `comment_reactions_select_public` (SELECT, true) — одно и то же.

**Решение:** Удалить дубли.

---

## План исправлений

### Фаза 1: СЕГОДНЯ (критические уязвимости)

| # | Что | Как |
|---|-----|-----|
| 1 | Ротировать R2 ключи | Cloudflare Dashboard → R2 → API Tokens |
| 2 | Создать Edge Function для загрузки | Supabase → Edge Functions → upload-file |
| 3 | Удалить R2 секреты из клиентского кода | Убрать `VITE_R2_*`, r2-upload.ts переписать на вызов Edge Function |
| 4 | Очистить .env из git-истории | `bfg --delete-files .env` |
| 5 | Установить DOMPurify | `npm i dompurify @types/dompurify`, обернуть все dangerouslySetInnerHTML |

### Фаза 2: ЭТА НЕДЕЛЯ (безопасность)

| # | Что | Как |
|---|-----|-----|
| 6 | Включить RLS на 7 таблицах | Одна SQL-миграция (см. H1) |
| 7 | Исправить WITH CHECK(true) | Миграция для 3 политик |
| 8 | Задать search_path у 28 функций | Одна миграция с ALTER FUNCTION |
| 9 | Добавить ProtectedRoute | Компонент + обёртка маршрутов в App.tsx |
| 10 | Включить Leaked Password Protection | Supabase Dashboard |
| 11 | Валидировать auth redirect | Проверка в AuthPage.tsx |

### Фаза 3: БЛИЖАЙШИЙ СПРИНТ (производительность + качество)

| # | Что | Оценка бандла |
|---|-----|-------------|
| 12 | Lazy-load HomePage, ArticlePage, ProfilePage | -50-100KB initial |
| 13 | Удалить gsap из dependencies | -30KB |
| 14 | Mock-данные за DEV-флагом | -100KB+ |
| 15 | Lazy-load тема-пресетов | -50KB+ |
| 16 | React.memo на карточках | ×5-10 perf на списках |
| 17 | Исправить кэширование (ProfilePage, DraftsPage) | Меньше запросов |
| 18 | Добавить ErrorBoundary | Устойчивость к краху |
| 19 | Заменить console.log на logger | Чистая консоль в prod |
| 20 | Обновить тип Article, убрать as any | Type safety |

### Фаза 4: ТЕХНИЧЕСКИЙ ДОЛГ

| # | Что |
|---|-----|
| 21 | Обновить ESLint 8→9, @typescript-eslint 6→8 |
| 22 | Удалить axios и legacy axios.ts |
| 23 | Удалить gsap, express в devDependencies |
| 24 | npm audit + добавить в CI |
| 25 | Добавить loading="lazy" и width/height к img |
| 26 | Удалить дубли политик на comment_reactions |
| 27 | Добавить индексы follows(following_id), notifications(user_id, created_at) |

---

**Общая оценка экономии бандла от фаз 1-3: ~350-400KB gzipped.**
**Закрытие security-проблем: с 48 до 0 по Supabase Advisors.**

Никаких изменений не внесено — только анализ и отчёт.
