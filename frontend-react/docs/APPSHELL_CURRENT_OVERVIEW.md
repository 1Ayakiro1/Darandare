# AppShell — текущая архитектура (обзор)

Детальное описание текущего App Shell: маршруты, компоненты, контекст, константы и использование на страницах.

---

## 1. Роль и границы

- **AppShell** — единая оболочка для раздела «Сообщество» и админки: левая боковая панель (rail + вторая панель), верхняя полоса (TopBar), область контента с `Outlet`, FAB создания.
- **Где показывается:** все маршруты, обёрнутые в `AppShellLayout`: `/community/*`, `/admin/*`, а также страницы под pathless layout `_appshell` (профиль, новости, FAQ, правила, помощь, обратная связь, изменения, соцсети).
- **Где не показывается:** лендинг (`/`), авторизация (`/auth`), маршруты без этого layout (например часть настроек/легала, если вынесены отдельно). На этих страницах `useAppShell().insideAppShell === false`.

---

## 2. Маршрутизация

### 2.1. Три точки входа в AppShell

| Файл | Роль | Дочерние маршруты |
|------|------|-------------------|
| `app/routes/_appshell.tsx` | Pathless layout: рендерит `<AppShellLayout><Outlet /></AppShellLayout>` | Все `_appshell.*` |
| `app/routes/community.tsx` | Layout с path `/community`: тот же shell | `community.articles`, `community.posts`, `community.discussions`, `community.more`, вложенные (channels, discussions by id, feed-settings, notifications, settings и т.д.) |
| `app/routes/admin.tsx` | Layout с path `/admin`: `AdminProtectedRoute` + shell | `admin._index`, `admin.users`, `admin.moderation`, и т.д. |

Итого: один и тот же `AppShellLayout` используется в трёх layout-маршрутах. Дочерние route рендерятся в `<Outlet />` внутри shell.

### 2.2. Дочерние маршруты под `_appshell` (pathless)

- `_appshell.profile.$id.tsx` → `/profile/:id`
- `_appshell.news._index.tsx` → `/news`
- `_appshell.faq._index.tsx` → `/faq`
- `_appshell.help._index.tsx` → `/help`
- `_appshell.rules._index.tsx` → `/rules`
- `_appshell.feedback._index.tsx` → `/feedback`
- `_appshell.changes._index.tsx` → `/changes`
- `_appshell.social._index.tsx` → `/social`

Эти экраны получают левую панель + TopBar + контент без отдельного SiteHeader (через `insideAppShell`).

---

## 3. Структура компонентов

```
AppShellLayout (Provider + Inner)
├── AppShellLeftCluster
│   ├── Rail (фиксированная ширина 80px)
│   │   └── AppShellNav (variant="rail", showAccount=false, showLogo=true)
│   ├── AppShellSecondPanel (контекстное подменю по секции)
│   ├── Resize handle (только desktop)
│   └── Footer (только desktop): AccountSheet, NotificationPopover, ссылка Settings
├── Контентная колонка (скрыта на mobile при mobileNavOpen)
│   ├── AppShellTopBar
│   └── #app-shell-scroll
│       ├── Outlet (страницы)
│       └── AppShellFAB
```

- **LeftCluster:** один `aside` с `border-r`, фон `bg-surface-subtle/50`. Ширина: rail 80px + вторая панель (resizable 200–420px, по умолчанию 240px) + ручка 4px. На мобиле при открытой навигации кластер на всю ширину, без ресайза.
- **Контентная колонка:** `flex-1`, скролл у `#app-shell-scroll`. В админке контент дополнительно обёрнут в `max-w-[1600px] mx-auto p-4 sm:p-6`.

---

## 4. AppShellContext

**Файл:** `src/components/app-shell/AppShellContext.tsx`

| Поле | Тип | Назначение |
|------|-----|------------|
| `insideAppShell` | boolean | В Provider всегда `true`; вне Provider (дефолт) — `false`. Страницы по нему решают, рендерить ли SiteHeader и какой контейнер использовать. |
| `pageTitle` / `setPageTitle` | string \| null | Заголовок в TopBar; при `null` заголовок берётся из пути (`getTitleKeyForPath`). |
| `customTitle` / `setCustomTitle` | ReactNode | Кастомный блок вместо строки (например канал + подписчики). |
| `leftActions` / `setLeftActions` | ReactNode | Кнопки слева в TopBar (напр. «Назад» на странице статьи). |
| `rightActions` / `setRightActions` | ReactNode | Кнопки справа в TopBar. |
| `rightPanelOpen` / `setRightPanelOpen` | boolean | Правая панель (Telegram-style): открыта/закрыта. |
| `rightPanelContent` / `setRightPanelContent` | ReactNode | Контент правой панели (Discover: тренды, теги и т.д.); страницы задают через setRightPanelContent, layout рендерит колонку или Sheet. |
| `mobileNavOpen` / `setMobileNavOpen` | boolean | На мобиле: true = виден rail + вторая панель, false = виден контент + TopBar с кнопкой «Назад». |

Вне провайдера все сеттеры — no-op, `insideAppShell === false`, `mobileNavOpen === true` по умолчанию.

---

## 5. Константы и конфиг (`constants.ts`)

### 5.1. Основная навигация (rail / drawer)

- **APP_SHELL_NAV_ITEMS:** Home (`/community`), Articles (`/community/articles`), Posts (`/community/posts`), Discussions (`/community/discussions`), More (`/community/more`). Иконки: Phosphor (House, Newspaper, MegaphoneSimple, ChatsTeardrop, DotsThreeCircle).
- **PATH_TO_TITLE_KEY:** маппинг pathname → i18n ключ заголовка для TopBar.
- **getTitleKeyForPath(pathname):** возвращает ключ для заголовка; учитывает статьи/посты/каналы/обсуждения/профиль/настройки/админку.

### 5.2. Вторая панель (Second Panel)

- **AppShellSectionId:** `'home' | 'articles' | 'posts' | 'discussions' | 'settings' | 'notifications' | 'more' | 'admin'`.
- **SECOND_PANEL_CONFIG:** для каждой секции — список пунктов (path, labelKey, icon). Для `discussions` и `posts` в SecondPanel дополнительно подгружаются дерево категорий и подписки на каналы.
- **getSectionFromPath(pathname):** определяет текущую секцию по пути (в т.ч. `/profile/:id` → home, `/community/feed-settings` → articles).
- **CREATE_ARTICLE_STEPS:** шаги визарда создания статьи в подменю при `/community/articles/create`.
- **Admin:** `ADMIN_SECOND_PANEL_GROUPS`, `ADMIN_SEGMENT_TO_LABEL`, `getAdminBreadcrumbs`, `getSettingsBreadcrumbs`.

### 5.3. Bottom Bar (мобильный)

- **BOTTOM_BAR_NAV_ITEMS:** 4 пункта (Home, Explore, Notifications, Profile) с путями и правилами `isActive`. Profile использует `getPath(user)`.
- **BOTTOM_BAR_CREATE_ITEMS:** статья, пост, обсуждение (для FAB-меню).
- BottomBar импортирует эти константы из app-shell и рендерится в `root.tsx` (вне shell), виден на всех страницах кроме лендинга.

---

## 6. Компоненты по файлам

### 6.1. AppShellLayout.tsx

- Обёртка: `AppShellProvider` → `AppShellLayoutInner`.
- **Inner:** `useMediaQuery(TABLET_BREAKPOINT)` = mobile; `mobileNavOpen` из контекста; `showContentColumn = !isMobile || !mobileNavOpen` — на мобиле при открытой навигации контентная колонка скрыта.
- Рендер: LeftCluster + колонка (TopBar + scroll + Outlet + FAB). Для `/admin` контент в обёртке `max-w-[1600px] mx-auto p-4 sm:p-6`.

### 6.2. AppShellLeftCluster.tsx

- Константы: `SIDEBAR_RAIL_WIDTH = 80`, `SIDEBAR_PANEL_MIN/MAX/DEFAULT`, resize handle 4px.
- Ресайз второй панели: mousedown на ручке, mousemove/mouseup на document; двойной клик — сброс в default; клавиши Left/Right/Home.
- На мобиле при `mobileNavOpen` кластер на 100% ширины; на desktop — фиксированная суммарная ширина.
- Footer (только desktop): карточка с AccountSheet (без popover уведомлений в ней), NotificationPopover, ссылка на настройки (иконка Gear).

### 6.3. AppShellNav.tsx

- **Варианты:** `rail` (иконки + подписи снизу, компактно) и `drawer` (полноразмерные пункты с текстом сбоку). В текущем коде используется только `rail` (в LeftCluster); drawer зарезервирован.
- Пункты: логотип (Link на `/community`), APP_SHELL_NAV_ITEMS, при `useAdminRole().isModerator` — разделитель + Admin с бейджем `useAdminStats().totalBadge`.
- Активность: Home по точному пути; More через `isMoreSectionPath`; остальное по `pathname.startsWith(item.path)`.
- В rail: активный пункт — вертикальная полоска слева + заливка иконки.

### 6.4. AppShellSecondPanel.tsx

- Контекстное подменю в зависимости от `getSectionFromPath(pathname)`.
- **admin:** группы из `ADMIN_SECOND_PANEL_GROUPS`, фильтр по `useAdminRole().canAccess(level)`, бейджи moderation/reports из `useAdminStats`.
- **articles + create:** шаги CREATE_ARTICLE_STEPS по `step` в searchParams.
- **discussions:** статичные пункты (все обсуждения, закладки, мои темы) + дерево категорий (getDiscussionCategories), сворачиваемые группы, иконки из `discussionCategoryIcons`.
- **posts:** статичные пункты + список подписанных каналов (getSubscribedChannels), аватарки через normalizeR2Url.
- **Остальные секции:** рендер пунктов из `SECOND_PANEL_CONFIG[section]` с подсветкой по path/search.
- Скролл: `useScrollOnlyWhenOverflow(navRef)` для области навигации.

### 6.5. AppShellTopBar.tsx

- Высота 56px, `border-b border-border/50`, `px-4 sm:px-6`.
- На мобиле при видимой контентной колонке — кнопка «Назад» (CaretLeft), открывает навигацию (`setMobileNavOpen(true)`).
- Далее: `leftActions` (если есть), затем блок заголовка, затем `rightActions`.
- Заголовок: приоритет — admin breadcrumbs, затем settings breadcrumbs, затем `customTitle`, иначе `pageTitle` или результат `getTitleKeyForPath` + `t()`.
- Admin/Settings: Breadcrumb с Link на родительские сегменты и текущий как BreadcrumbPage.

### 6.6. AppShellFAB.tsx

- Показ: только на hub/list страницах: `/community`, `/community/articles`, `/community/posts`, `/community/discussions`; скрыт на create-страницах.
- Фиксированная позиция: `bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] right-4`, на lg `bottom-6 right-6`.
- Dropdown: статья, пост, обсуждение (те же пути, что в BOTTOM_BAR_CREATE_ITEMS). Иконка PencilSimple.

### 6.7. AdminCreateFAB.tsx

- Отдельный FAB для админки: те же координаты и стиль, контент — переданные `items` (labelKey, icon, onClick). Используется на страницах админки для создания подписок, новостей и т.д.

---

## 7. Использование на страницах (useAppShell)

- **insideAppShell:** в Provider всегда `true`; страницы под shell не рендерят отдельный SiteHeader.
- **setPageTitle:** установка заголовка в TopBar (профиль, админка).
- **setLeftActions:** кнопка «Назад» на странице статьи в shell.
- **setRightActions:** действия справа в TopBar (канал и др.).
- **setCustomTitle:** кастомный заголовок (например канал + подписчики).
- **setRightPanelContent / setRightPanelOpen:** контент правой панели (Discover: тренды, теги и т.д.) — главная, посты и др. задают контент, layout рендерит колонку или Sheet.

Страницы, которые используют контекст: HomePage, PostsCatalogPage, PostsPage, FeedSettingsPage, CommunityHubPage, HubPage, ChannelPage, CreateDiscussionPage, CreateChannelPage, DiscussionDetailPage, PostDetailPage, ArticlePage, ProfilePage, SettingsPage, FAQPage, RulesPage, NewsPage, ChangesPage, AdminUserDetailPage и др.

---

## 8. Связанные сущности

- **BottomBar:** в `root.tsx`, скрыт на лендинге; использует `BOTTOM_BAR_NAV_ITEMS`, `BOTTOM_BAR_CREATE_ITEMS`, `isBottomBarItemActive` из app-shell constants; отдельный запрос на unread count уведомлений.
- **TABLET_BREAKPOINT** (из `@/lib/constants`): используется в Layout и LeftCluster для переключения mobile/desktop.
- **AccountSheet, NotificationPopover:** в левом кластере (desktop footer) и в AppShellNav при showAccount (drawer).
- **Правая панель (Discover):** контент задаётся страницами через `setRightPanelContent`; layout рендерит колонку (desktop) или Sheet (mobile). Отдельного DiscoverSheet нет.

---

## 9. Экспорты (index.ts)

- Layout: `AppShellLayout`
- LeftCluster: `AppShellLeftCluster`, `SIDEBAR_RAIL_WIDTH`, `SIDEBAR_PANEL_DEFAULT`, `SIDEBAR_PANEL_MIN`, `SIDEBAR_PANEL_MAX`
- Навигация: `AppShellNav`, `AppShellTopBar`, `AppShellFAB`
- Контекст: `AppShellProvider`, `useAppShell`, `AppShellContextValue`
- Константы: `APP_SHELL_NAV_ITEMS`, `getTitleKeyForPath`, `COMMUNITY_BASE`, `AppShellNavItem`

`AppShellSecondPanel` и `AdminCreateFAB` не реэкспортируются из index; импортируются напрямую из своих файлов там, где нужны.

---

Этот документ отражает состояние кода на момент изучения и может обновляться при изменении AppShell.
