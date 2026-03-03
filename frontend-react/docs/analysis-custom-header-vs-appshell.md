# Аудит: кастомный хедер вместо хедера AppShell

## Контекст

В приложении основной хедер страниц внутри Community — это **AppShell TopBar** (`AppShellTopBarInner` в `src/components/app-shell/AppShellTopBar.tsx`). Он рендерит один и тот же DOM-элемент:

- **DOM:** `header.flex.h-14.shrink-0.items-center.gap-2.border-b.border-border/50.bg-background.px-4.sm:px-6`
- **Высота:** 56px (h-14), позиция сверху контентной колонки.

Контент заголовка (текст или нода) задаётся так:

1. **`customTitle`** (из `useAppShell()`) — если задан, в TopBar рендерится он вместо текста.
2. **`pageTitle`** (из `useAppShell()`) — если задан, используется как строка заголовка.
3. **Иначе** — заголовок по пути: `getTitleKeyForPath(pathname)` → i18n-ключ из `PATH_TO_TITLE_KEY` в `constants.ts`.

---

## «Мои хабы» в хедере

**Вопрос:** это кастомный хедер или обычный AppShell?

**Ответ:** это **обычный хедер AppShell** с заголовком по пути.

- Маршрут: `/:realm/community/feed-settings` (нормализуется в `/community/feed-settings`).
- В `constants.ts`: `PATH_TO_TITLE_KEY['/community/feed-settings'] = 'appShell.secondPanel.configureFeed'`.
- В `ru.json`: `feedSettings.configureFeed` → «Мои хабы».

То есть страница «Настройка ленты» не подменяет хедер — она использует тот же AppShell TopBar, а текст «Мои хабы» приходит из маппинга пути в константах.

---

## Где заголовок AppShell задаётся кастомно (setPageTitle / setCustomTitle)

Эти страницы **остаются внутри AppShell** и не рисуют свой `<header>`. Они меняют только **содержимое** одного и того же TopBar.

| Файл | Что задаётся | Маршрут(ы) |
|------|----------------|-------------|
| `src/pages/BlogPage.tsx` | `setCustomTitle(...)` — название блога, подписчики, кнопки | `/:realm/community/blogs/:slug` |
| `src/pages/ProfilePage.tsx` | `setPageTitle(displayUsername)` | `/:realm/profile/:id` |
| `src/pages/ArticlePage.tsx` | `setPageTitle(article?.title ?? t('article.pageTitle'))` | `/:realm/community/articles/:id` |
| `src/pages/admin/AdminUserDetailPage.tsx` | `setPageTitle(data.profile.username)` | `/admin/users/:id` |

---

## Где рисуется свой `<header>` (кастомный хедер вместо/поверх AppShell)

### 1. Страницы вне AppShell (корневые маршруты без `$realm`)

У этих маршрутов **нет** обёртки AppShell, поэтому у них свой полный layout и свой фиксированный хедер — это не «вместо» AppShell, а отдельные страницы.

| Страница | Маршрут | Файл | Описание хедера |
|----------|---------|------|------------------|
| Список коллекций | `/collections` | `CollectionsListPage.tsx` | Свой `fixed` header: «Коллекции», кнопки назад/создать |
| Коллекция | `/collections/:id` | `CollectionDetailPage.tsx` | Свой `fixed` header: название коллекции, назад, меню |
| Достижения | `/achievements` | `AchievementsPage.tsx` | Свой `fixed` header: «Достижения», назад (два варианта layout) |

### 2. Страницы внутри AppShell с дополнительным своим `fixed` header

Маршруты лежат под `$realm` (есть AppShell TopBar), но **в контенте** страница ещё рисует свой `fixed` header. В итоге визуально — два уровня: TopBar AppShell и ниже свой хедер страницы.

| Страница | Маршрут | Файл | Описание |
|----------|---------|------|----------|
| Тренды статей | `/:realm/community/articles/trending` | `TrendingPage.tsx` | Свой `fixed` header в контенте |
| Редактирование статьи | `/:realm/community/articles/:id/edit` | `EditArticlePage.tsx` | Свой `fixed` header в контенте |

### 3. Компоненты с собственным header, но не как страница

- **ReadingListPage.tsx** — рисует свой `fixed` header в нескольких ветках. Сейчас маршрут `/reading-list` редиректит на `/:realm/community/bookmarks`, сам `ReadingListPage` ни один роут не рендерит (фактически не используется).
- **DraftsPage.tsx** — рисует свой `fixed` header. Маршрут `/drafts` только редиректит на `/:realm/community`, `DraftsPage` ни один роут не импортирует (мёртвый или задел на будущее).

---

## Сводка по типам

| Тип | Описание |
|-----|----------|
| **Обычный AppShell по пути** | Например, «Мои хабы» на `feed-settings` — один общий TopBar, заголовок из `PATH_TO_TITLE_KEY`. |
| **Кастомный контент в том же TopBar** | BlogPage, ProfilePage, ArticlePage, AdminUserDetailPage — один TopBar, контент через `setPageTitle`/`setCustomTitle`. |
| **Страницы без AppShell** | CollectionsListPage, CollectionDetailPage, AchievementsPage — свой полный layout и свой header. |
| **AppShell + свой fixed header в контенте** | TrendingPage, EditArticlePage — дублирование уровня «шапки» в контенте. |
| **Свой header, роут не рендерит страницу** | ReadingListPage, DraftsPage — компоненты с собственным header, но не подключены к маршрутам. |

---

## Выполненная унификация (2026-02-28)

Все кастомные хедеры удалены; везде используется только AppShell TopBar.

1. **TrendingPage** — оставлен только контент в ScrollArea; ветка с собственным header удалена.
2. **EditArticlePage** — убран `fixed` header; заголовок задаётся через `setPageTitle` в AppShell.
3. **Collections** — маршруты перенесены под `/:realm/community/collections`; редиректы с `/collections`; хедеры убраны; заголовки через PATH_TO_TITLE_KEY и `setPageTitle` для детали.
4. **Achievements** — маршрут перенесён под `_appshell.achievements` (URL остаётся `/achievements`); хедеры убраны.
5. **ReadingListPage и DraftsPage** — добавлены маршруты `/:realm/community/bookmarks` и `/:realm/community/drafts`; редиректы обновлены; хедеры убраны; кнопки (Clear all / New draft) перенесены в контент.

Ссылки в AccountSheet, HotkeysListener и HubBookmarksPreview переведены на realm-scoped пути (`communityBase + '/collections'` и т.д.).
