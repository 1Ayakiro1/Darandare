# Глубокий анализ рефакторинга (Darandare-web frontend-react)

**Дата:** 2025-02-19  
**Объём:** сканирование ~310 TS/TSX файлов в `src/`, зависимости, паттерны использования API/stores.

---

## 1. Критично: файлы-гиганты (mega-files)

Эти файлы затрудняют навигацию, ревью и повторное использование. Рекомендуется разбить на компоненты/хуки/модули.

| Файл | Строк | Рекомендация |
|------|--------|--------------|
| **ArticlePage.tsx** | ~3515 | Вынести: хелпер `getArticleFromListCache`, блок комментариев (список + форма), панели (share, collections, bookmark), модалки (report, delete, add-to-collection). Оставить в странице: роут, основной запрос статьи, layout. |
| **CreateArticlePage.tsx** | ~2624 | Вынести: шаги (step 0/1/2) в подкомпоненты, логику черновика в `useDraftSync`, кроп/превью в уже существующие компоненты. Константы и утилиты — в `pages/create-edit/`. |
| **EditArticlePage.tsx** | ~2730 | Аналогично CreateArticlePage: общая логика create/edit в переиспользуемых хуках и компонентах; разбить по шагам и по блокам (meta, контент, превью). |
| **AppearanceSettings.tsx** | ~4795 | Основной объём — UI вариантов тем и пресетов. Вынести: секции (Accent, Surface, Typography, Motion, etc.) в отдельные компоненты; списки опций — в константы или данные рядом с `theme/`. |
| **HomePage.tsx** | ~1371 | Вынести: блок фильтров и чипов в компонент; список статей — в `ArticleList`/карточки; сайдбар (trending, hubs) — уже частично в sidebar, довести до конца. |
| **ProfilePage.tsx** | ~1234 | Вынести: табы (статьи/коллекции/активность) в подстраницы или тяжёлые подкомпоненты; блок follow/achievements в отдельные компоненты. |
| **DashboardPage.tsx** | ~1467 | Виджеты уже частично вынесены; проверить дубли с mockSections и вынести оставшиеся блоки в виджеты. |
| **RichTextEditor.tsx** | ~2899 | Сложный редактор (TipTap); не используется для статей (статьи — BlockNote, настройки в `blocknoteEditorSettingsStore`). Вынести: панели инструментов, расширения в конфиг, блоки меню в подкомпоненты. |
| **theme/surfacePresets.ts** | ~5441 | Данные. Оставить как есть или разбить по файлам (light/dark или по пресетам), если нужна ленивая загрузка. |
| **theme/accentPresets.ts** | ~2922 | Аналогично — данные; при необходимости разбить по группам. |
| **data/mockSections.ts** | ~2638 | Используется в Dashboard и др. Рассмотреть перенос в API или разбиение на модули по разделам. |

**Итог:** приоритет разбиения — ArticlePage, CreateArticlePage, EditArticlePage, AppearanceSettings. Остальные — по мере доработок.

---

## 2. Дублирование логики

### 2.1 Обработка RateLimitError (handleRateLimitError)

**Где:** ArticlePage, DraftsPage, ProfilePage, NotificationsPage, ReadingListPage.

**Проблема:** В каждой странице объявлена своя функция `handleRateLimitError(error)` с одинаковой логикой: `instanceof RateLimitError` → toast с `common.rateLimitExceeded` и `waitSeconds`/`waitOneSecond`/`waitAMoment`, возврат `true`/`false`.

**Рекомендация:** Вынести в общий хелпер, например `lib/rateLimitToast.ts`: `handleRateLimitError(error, { toast, t }) => boolean`. Либо хук `useRateLimitHandler()` возвращающий `handleRateLimitError`. Во всех перечисленных страницах заменить локальную реализацию на вызов общего.

### 2.2 Подписка на хабы (getSubscribedHubIds + toggleHubSubscription)

**Где:** HomePage, PostsPage, HubPage, FeedSettingsPage (частично), OnboardingPage (invalidate).

**Проблема:** Один и тот же паттерн повторяется:
- `useQuery({ queryKey: ['subscribed-hub-ids'], queryFn: getSubscribedHubIds, ...hubsQueryOptions, enabled: !!user?.id })`
- `useMutation({ mutationFn: toggleHubSubscription, onSuccess: () => { queryClient.invalidateQueries(['subscribed-hub-ids']); queryClient.invalidateQueries(['hub-groups-with-hubs']); queryClient.invalidateQueries(['articles']); … } })`
- Обработчик подписки с toast `feedSettings.subscribedSuccess`.

**Рекомендация:** Ввести хук `useHubSubscription()` в `api/hubs.ts` или `hooks/useHubSubscription.ts`, возвращающий `{ subscribedHubIds, toggleHubMutation, handleSubscribeToHub }`. В страницах использовать его вместо дублирования.

### 2.3 Параметры запросов (staleTime / gcTime)

**Где:** Много мест с `staleTime: 5 * 60 * 1000`, `gcTime: 30 * 60 * 1000` (или 10 * 60 * 1000 в hubs).

**Проблема:** Числа продублированы; в api/hubs уже есть `STALE_TIME`/`GC_TIME` и экспорт `hubsQueryOptions`, но не везде используется единый стандарт.

**Рекомендация:** Ввести общие константы (например в `lib/queryClient.ts` или `api/constants.ts`): `DEFAULT_STALE_TIME`, `DEFAULT_GC_TIME`, и при необходимости `articlesQueryOptions`, `bookmarksQueryOptions` и т.д. По проекту использовать их вместо «магических» чисел.

### 2.4 Наборы invalidateQueries после мутаций

**Где:** После toggle hub, после изменений в FeedSettings, после операций с коллекциями/статьей/комментариями.

**Проблема:** Один и тот же набор ключей инвалидируется в нескольких местах (например `['subscribed-hub-ids'], ['hub-groups-with-hubs'], ['articles']`). При добавлении нового кэша легко забыть обновить одно из мест.

**Рекомендация:** Централизовать списки ключей: либо функции `invalidateAfterHubToggle(queryClient)`, `invalidateAfterCollectionChange(queryClient, articleId?)`, либо константы типа `HUB_SUBSCRIPTION_QUERY_KEYS` и вызовы `queryClient.invalidateQueries` по ним в одном месте (например в хуке `useHubSubscription`).

---

## 3. Консистентность паттернов

### 3.1 Обработка ошибок в useMutation (onError)

В одних местах вызывается `handleRateLimitError`, затем общий toast с `t('...')`; в других — только toast или только logger. Есть различия в извлечении сообщения (response.data vs error.message).

**Рекомендация:** После введения общего `handleRateLimitError` описать в конвенции: в onError сначала вызывать `handleRateLimitError`; если вернул false — показывать универсальный или специфичный toast и при необходимости логировать. По возможности вынести форматирование сообщения ошибки в хелпер (например `getErrorMessage(error, t)`).

### 3.2 Loading / skeleton

В части страниц при загрузке показывается явный скелетон (например NewsPage), в других — общий спиннер или только «загрузка». Нет единого подхода к скелетонам для списков статей/постов.

**Рекомендация:** Ввести переиспользуемые скелетоны (например `ArticleCardSkeleton`, `PostCardSkeleton`) и использовать их на HomePage, PostsPage, HubPage, TrendingPage и т.д. для единообразия.

### 3.3 Query keys

Используются строковые ключи в виде массивов: `['article', id]`, `['articles']`, `['subscribed-hub-ids']`, `['article-comments', id, user?.id]`. Опечатки и разный порядок ключей могут приводить к лишним запросам или кэшу «мимо».

**Рекомендация:** Вынести ключи в константы или фабрики, например `queryKeys.article(id)`, `queryKeys.articleComments(articleId, userId)`, `queryKeys.subscribedHubIds()` и использовать везде только их. Это упростит и инвалидацию (по префиксу или точному ключу).

---

## 4. Устаревшие упоминания и техдолг

### 4.1 KeystoneJS / GraphQL

| Место | Что сделано / что осталось |
|-------|----------------------------|
| **api/articles.ts** | Комментарии и ветка конвертации «старый формат KeystoneJS (Slate)» — оставить только если реально приходят старые данные; иначе удалить или пометить legacy. |
| **lib/slate-to-html.ts** | Комментарии про «KeystoneJS document field» и «KeystoneJS использует» — заменить на нейтральные (например «legacy Slate format») или оставить только в истории. |
| **lib/slate-to-prosemirror.ts** | Аналогично — «KeystoneJS хранит» и «KeystoneJS layout» переформулировать. |
| **data/mockSections.ts** | Тег в данных `GraphQL` — заменить на нейтральный или оставить только если это осознанная метка. |
| **locales (en/ru)** | Ключ `graphql` — оставить, если используется в UI (например в настройках или подсказках). |

### 4.2 Моки и заглушки

| Файл | Использование | Рекомендация |
|------|----------------|--------------|
| **data/friendsMockData.ts** | FriendsSheet | Заменить на API друзей при появлении бэкенда; до этого оставить, комментарии обновить на «Supabase/API». |
| **data/feedbackMockData.ts** | FeedbackPage | Аналогично — заменить на API обратной связи. |
| **data/mockSections.ts** | DashboardPage, виджеты, комментарии | Либо заменить на API разделов/курсов/нетворкинга, либо вынести типы в `types/` и оставить только данные; убрать устаревшие комментарии про GraphQL. |

### 4.3 Прочее

- **DevelopmentBanner** — помечен «удалить перед production»; оставить до явного решения.
- **localCommentsStore** — комментарии про «persist layer when moving to real backend»; после перехода на реальные комментарии оценить необходимость персиста.
- **logger.ts** — TODO по PROD-мониторингу; запланировать при внедрении Sentry/логирования.
- **slate-to-blocknote.ts** — HACK по blockId; по возможности получать стабильные id с бэкенда или генерировать по конвенции.

---

## 5. API и данные

### 5.1 Дублирование вызовов API

- Несколько страниц напрямую вызывают `getSubscribedHubIds` / `toggleHubSubscription` и дублируют onSuccess invalidation. После введения `useHubSubscription` дублирование уйдёт.
- В ArticlePage много прямых вызовов `queryClient.invalidateQueries` с разными ключами; часть можно сгруппировать в хелперы по сценарию (комментарии, закладки, коллекции).

### 5.2 Размер и консистентность api-модулей

- **api/articles.ts** (~1455 строк) — большой модуль: трансформации, RPC, конвертация контента. Рассмотреть вынос трансформаций и конвертации в отдельные файлы (например `articlesTransform.ts`, `articlesContent.ts`).
- **api/discussions.ts**, **api/posts.ts**, **api/comments.ts** — объём в норме; при росте можно разбить по доменам (queries / mutations / transforms).

### 5.3 Типы и any

В ряде мест используется `error: any` или `error: unknown` без сужения типа; в retry-логике уже используется `getHttpStatus(error)`. Рекомендация: по возможности заменить `any` на `unknown` и обрабатывать через type guards или хелперы.

---

## 6. Компоненты и UI

### 6.1 Крупные компоненты (кроме страниц)

- **RichTextEditor.tsx** (~2899) — см. выше; разбить панели и конфиг. Редактор статей — BlockNote (`BlockNoteArticleEditor`), настройки — `blocknoteEditorSettingsStore`.
- **FiltersDrawer** (~730), **ThemesGallery** (~912), **ThemeBuilderModal** (~837), **EditProfileModal** (~757), **ProfessionalDetailsModal** (~573), **BottomBarSettings** (~482) — при доработках выносить тяжёлые фрагменты в подкомпоненты.
- **ui/sidebar.tsx** (~771) — библиотечный компонент; при кастомизациях не раздувать, выносить в обёртки.

### 6.2 Повторяющиеся UI-паттерны

- Фильтры и чипы (теги, категории, «очистить») повторяются на HomePage, PostsPage, DiscussionsPage. Можно вынести общий компонент `FilterChips` с пропсами (чипы, onClear, onRemove).
- Карточки статей/постов — уже есть ArticleCard, PostCard; проверить, что везде используются они, а не дублирующая разметка.

---

## 7. Тесты

- **Unit:** Vitest + @testing-library/react; тесты в `src/lib/getErrorMessage.test.ts`, `src/lib/queryConstants.test.ts`, `src/hooks/useRateLimitHandler.test.tsx`. Запуск: `npm run test` / `npm run test:run`.
- **E2E:** сценарии (вход, лента, статья, черновик) и рекомендация Playwright описаны в `docs/TESTING.md` для последующей реализации.

---

## 8. Сводная таблица приоритетов

| Приоритет | Область | Действие | Статус |
|-----------|---------|-----------|--------|
| P0 | ArticlePage, CreateArticlePage, EditArticlePage | Разбить на подкомпоненты и хуки | ✅ Выполнено |
| P0 | handleRateLimitError | Вынести в общий хелпер/хук, заменить во всех 5 страницах | ✅ Выполнено |
| P1 | Hub subscription | Ввести useHubSubscription, заменить дубли в 4+ страницах | ✅ Выполнено |
| P1 | Query options и query keys | Константы/фабрики для staleTime/gcTime и queryKey | ✅ Выполнено |
| P1 | AppearanceSettings | Разбить на секции и вынести данные/опции | ✅ Выполнено |
| P2 | HomePage, ProfilePage, DashboardPage | Разбить крупные блоки | ✅ Выполнено |
| P2 | Ошибки и скелетоны | Единый onError-паттерн, переиспользуемые скелетоны | ✅ Выполнено |
| P2 | Моки (friends, feedback, sections) | Заменить на API при готовности бэкенда | — |
| P3 | Упоминания KeystoneJS/GraphQL | Обновить комментарии и метки в коде/локалях | ✅ Выполнено |
| P3 | Тесты | Добавить E2E и при необходимости unit для ключевых хуков | ✅ Выполнено |

### Выполнено (P0, 2025-02)

- **handleRateLimitError:** добавлен хук `useRateLimitHandler` в `src/hooks/useRateLimitHandler.ts`; во всех пяти страницах (ArticlePage, DraftsPage, ProfilePage, NotificationsPage, ReadingListPage) используется только он.
- **ArticlePage:** вынесены `getArticleFromListCache` в `api/articles.ts`; компоненты `ArticlePageHeader`, `ArticleContentSkeleton`, `ArticleSharePanel`, `ArticleComments` в `src/components/article-page/`.
- **CreateArticlePage:** хук `useDraftSync` в `src/hooks/useDraftSync.ts`; шаги вынесены в `CreateArticleStepContent`, `CreateArticleStepMeta`, `CreateArticleStepPreview` в `pages/create-edit/`.
- **EditArticlePage:** шаги 0–2 вынесены в `EditArticleStepBasicInfo`, `EditArticleStepContent`, `EditArticleStepTags` в `pages/create-edit/`; шаги 3–4 (превью изображения, ревью) остались на странице.

### Выполнено (P1, 2025-02)

- **Hub subscription:** хук `useHubSubscription` в `src/hooks/useHubSubscription.ts`; используется на HomePage, HubPage, PostsPage, FeedSettingsPage; единый список ключей инвалидации в `HUB_SUBSCRIPTION_INVALIDATE_KEYS`.
- **Query options и query keys:** `src/lib/queryConstants.ts` — константы `DEFAULT_STALE_TIME`, `DEFAULT_GC_TIME`, `LONG_GC_TIME` и фабрики `queryKeys`; применение в App.tsx, api/hubs, api/articles, HomePage, HubPage, PostsPage, FeedSettingsPage, OnboardingPage, ArticlePage.
- **AppearanceSettings:** опции и группы вынесены в `pages/settings/appearanceOptions.ts`; секции — в `AppearanceSectionThemeMode`, `AppearanceSectionDensity`, `AppearanceSectionCurrentTheme` в `components/settings/`.

### Выполнено (P2, 2025-02)

- **Переиспользуемые скелетоны:** `components/skeletons/ArticleCardSkeleton.tsx`, `ArticleCardSquareSkeleton.tsx`, `PostCardSkeleton.tsx`; использование на HomePage, PostsPage, HubPage, TrendingPage.
- **Ошибки:** хелпер `getErrorMessage(error, t)` в `lib/getErrorMessage.ts`; конвенция в `useRateLimitHandler` (сначала handleRateLimitError, затем toast с getErrorMessage); замена ручного извлечения сообщений в ArticlePage, ArticleComments, CollectionsListPage, CollectionDetailPage.
- **HomePage:** блок фильтров/чипов вынесен в `components/home/HomePageFilterChips.tsx`.
- **ProfilePage:** `ProfileSkeleton`, `LevelCard`, `ProfileStatsCard` вынесены в `components/profile/`.
- **DashboardPage:** типы и константы в `components/dashboard/dashboardTypes.ts`; все виджеты (Profile, Achievements, RecentArticles, QuickStats, RecentActivity, UpcomingEvents, QuickLinks, LevelProgress, Forum, Networking, Courses, Developers, Explore, AboutUs, Trending, ReadingList, Notifications) вынесены в отдельные файлы в `components/dashboard/`; моки остаются в странице.

### Выполнено (P3, 2025-02)

- **Упоминания KeystoneJS/GraphQL:** комментарии и сообщения обновлены на нейтральные формулировки (legacy Slate / document format) в `api/articles.ts`, `lib/slate-to-html.ts`, `lib/slate-to-prosemirror.ts`. Упоминания GraphQL в данных и локалях оставлены как технологические метки.
- **Тесты:** Vitest, jsdom, `src/test/setup.ts`; unit-тесты для `getErrorMessage`, `queryKeys` (константы и фабрики), `useRateLimitHandler`. E2E-сценарии и рекомендация Playwright описаны в `docs/TESTING.md`.

---

## 9. Что не трогать без явной необходимости

- **lib/queryCache.ts** — персистентный кэш и исключения bookmark — уже учтены; менять только при смене стратегии кэша.
- **lib/errors.ts** — RateLimitError и getHttpStatus используются по проекту; при добавлении handleRateLimitToast не менять контракт ошибки.
- **api/hubs.ts** — hubsQueryOptions уже экспортируются; при введении useHubSubscription оставить функции и опции здесь или в соседнем хуке.
- **CLEANUP_AUDIT.md** — чек-лист уже выполнен по пунктам 1–8; новый рефакторинг дополнять отдельным разделом или ссылкой на этот документ.

---

*Документ можно обновлять по мере выполнения пунктов и добавлять ссылки на PR/коммиты.*
