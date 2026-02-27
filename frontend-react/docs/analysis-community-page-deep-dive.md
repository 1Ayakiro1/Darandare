# Глубокий анализ страницы /community

> **Архитектура обновлена:** CommunityLayout и DiscoverSheet удалены; используется единый App Shell. Секции про два режима и CommunityLayout ниже сохранены как исторический контекст.

**Цель:** детальный разбор структуры, UX/UI, согласованности и лучших практик страницы сообщества без внесения изменений в код.

**Источники:** код (routes, CommunityHubPage, CommunityLayout, AppShell), документация (strategy-app-shell-redesign, analysis-right-panel-telegram-style, analysis-empty-areas-and-app-like-ux), исследования по community landing UX (Feverbee, Community UX, Vanilla, Hivebrite).

---

## 1. Текущая структура маршрутов

### 1.1. Дерево под /community

Все маршруты `/community/*` обёрнуты в **AppShellLayout** (файл `app/routes/community.tsx`). Вход в раздел — только через shell.

| Маршрут | Страница/компонент | Примечание |
|--------|---------------------|------------|
| `/community` | CommunityHubPage | Хаб: карточки разделов + быстрый доступ + каналы обсуждений |
| `/community/articles` | HomePage (лента статей) | Роут `community.articles._index.tsx` |
| `/community/articles/explore` | Explore (статьи) | Отдельная страница |
| `/community/articles/trending` | TrendingPage | Сводка/тренды статей |
| `/community/articles/create` | CreateArticlePage | Создание статьи |
| `/community/articles/:id` | ArticlePage | Просмотр статьи |
| `/community/articles/:id/edit` | EditArticlePage | Редактирование |
| `/community/posts` | PostsPage | Лента постов |
| `/community/posts/catalog` | PostsCatalogPage | Каталог постов |
| `/community/posts/:id` | PostDetailPage | Просмотр поста |
| `/community/discussions` | DiscussionsPage | Лента обсуждений |
| `/community/discussions/create` | CreateDiscussionPage | Создание обсуждения |
| `/community/discussions/:id` | DiscussionDetailPage | Просмотр обсуждения |
| `/community/channels` | (редирект или список) | Под постами |
| `/community/channels/create` | CreateChannelPage | Создание канала |
| `/community/channels/:slug` | ChannelPage | Страница канала |
| `/community/notifications` | NotificationsPage | Уведомления |
| `/community/settings`, `.../settings/:section` | Settings | Настройки |
| `/community/feed-settings` | FeedSettingsPage | Настройка ленты |
| `/community/more` | (вложенные: news, feedback, rules, faq, help, social) | Единая точка «Ещё» |
| `/community/explore` | Redirect → `/community/articles/explore` | Исторический алиас |
| `/community/hubs/:hubSlug` | HubPage | Хаб по slug |

### 1.2. Редиректы в /community

- `/forum` → `/community/articles`
- `/settings`, `/settings/:section` → `/community/settings` (и т.д.)
- `/notifications` → `/community/notifications`
- `/create`, `/create/discussion` → соответствующие create под /community

Точка входа в «сообщество» в приложении — **только** `/community` (и дочерние пути).

---

## 2. Два режима рендера: insideAppShell vs standalone

Почти все страницы раздела проверяют `useAppShell().insideAppShell` и ведут себя по-разному.

### 2.1. Когда insideAppShell === true (фактически всегда для /community)

- **CommunityHubPage:** рендерит только контент в `<main>` внутри `<div className="min-h-screen bg-background">`. Без SiteHeader (его даёт shell), без левого рельса.
- **HomePage (articles):** только `<main id="main" className="w-full ... p-4 sm:p-6">` с лентой. Без CommunityLayout, без левой колонки, без кнопки «Discover».
- **DiscussionsPage, PostsPage:** только `<main id="main" className="container ... px-4 sm:px-6">` с контентом. Без CommunityLayout.

То есть в shell у лент статей/постов/обсуждений **нет**:
- левого рельса 220px (Articles / Posts / Discussions + каналы);
- кнопки «Discover» и DiscoverSheet (тренды, теги, авторы);
- сайдбаров (MyHubs, Trending, TopAuthors, PopularTags и т.д.) — они передаются в shell через `setSidebarBlocks`/`setRightPanelContent` и отображаются во второй панели или в правой зоне по дизайну shell.

### 2.2. Когда insideAppShell === false (теоретический standalone)

- **CommunityHubPage:** добавляется SiteHeader сверху; контент тот же.
- **HomePage, DiscussionsPage, PostsPage:** оборачиваются в **CommunityLayout**: SiteHeader + левый рельс (CommunityLeftNav 220px) + main + кнопка Discover + DiscoverSheet с `sidebarBlocks`.

В текущей конфигурации роутов **все** `/community/*` всегда внутри `AppShellLayout`, поэтому `insideAppShell` для них всегда `true`. Ветки с CommunityLayout и SiteHeader для этих страниц — защитная/историческая логика; в нормальном сценарии не используются. Это создаёт мёртвый код и двойную поддержку двух вариантов вёрстки.

---

## 3. Роль хаба (/community) и дублирование с shell

### 3.1. Содержимое CommunityHubPage

- **Заголовок:** «Сообщество» + подзаголовок «Все разделы сообщества в одном месте».
- **Три карточки:** Статьи, Блоги (посты), Форум (обсуждения) — ведут на `/community/articles`, `/community/posts`, `/community/discussions`.
- **Быстрый доступ:** три кнопки — «Актуальное» (`/trending`), «Закладки» (`/reading-list`), «Активные обсуждения» (`/community/discussions?sort=active`).
- **Блок «Каналы обсуждений»:** компонент DiscussionChannels с выбором категории → переход в обсуждения с `?channel=...`.

Левая колонка shell уже содержит: Обзор (→ `/community`), Статьи, Посты, Обсуждения, Ещё. Вторая панель на экране «Обзор» (section === 'home') показывает те же сущности: лента статей, постов, обсуждений, закладки, активные. Таким образом:

- Карточки хаба дублируют пункты левого рельса и второй панели.
- «Быстрый доступ» на хабе частично дублирует вторую панель (ленты, закладки, активные).
- Уникальное на хабе — только блок каналов обсуждений и более «лендинговый» вид (карточки + текст).

С точки зрения best practices (Feverbee, Community UX, onboarding): лендинг сообщества должен чётко объяснять ценность и «для кого это», давать proof points и призывы к действию. Сейчас хаб в основном повторяет навигацию shell и не несёт отдельной ценностной истории или онбординга — это скорее «меню в виде карточек», чем полноценная landing page сообщества.

### 3.2. Несогласованность путей «Актуальное» (Trending)

- На хабе кнопка «Актуальное» ведёт на **`/trending`** (корневой маршрут).
- В второй панели shell для раздела «Статьи» есть пункт «Сводка/тренды» → **`/community/articles/trending`**.
- Оба маршрута рендерят **TrendingPage**; разница только в URL. TrendingPage сам проверяет `pathname === '/community/articles/trending'` для поведения в shell.

Итог: один и тот же контент доступен по двум путям; с точки зрения «всё сообщество под /community» логичнее иметь один канонический путь (например `/community/articles/trending`) и не уводить пользователя на `/trending` с хаба.

---

## 4. Layout и контейнеры

### 4.1. В AppShell (фактический режим)

- **CommunityHubPage:** `container px-4 sm:px-6 py-6 ... max-w-4xl mx-auto` — отдельное ограничение 4xl поверх container.
- **HomePage:** `w-full min-w-0 ... p-4 sm:p-6` без класса `container` — ширина задаётся родителем (shell).
- **DiscussionsPage, PostsPage:** `container ... px-4 sm:px-6 pt-4 sm:pt-6 pb-4 sm:pb-6`.

Разная семантика и ширина: хаб уже (max-w-4xl), лента статей — на всю ширину зоны контента, ленты постов/обсуждений — container. Это даёт визуальную и поведенческую непоследовательность при переходах между «Обзор» → «Статьи» → «Посты»/«Обсуждения».

### 4.2. CommunityLayout (standalone, не используется для /community)

- Main: `container space-y-6 ... px-4 sm:px-6`.
- Сетка: левая колонка 220px (CommunityLeftNav) + контент; на мобиле — горизонтальный сайдбар (mobileSidebar) + контент.
- Discover: кнопка «Discover» открывает DiscoverSheet с `sidebarBlocks` (тренды, теги, авторы и т.д.).

В режиме shell этого нет: ни левого рельса 220px, ни DiscoverSheet. Функция «обнаруживать контент» (тренды, теги, авторы) в shell реализована через вторую панель и, при необходимости, правую панель/контент, но не через единый Discover-лист как на standalone.

---

## 5. Вторая панель shell (Telegram-style)

Вторая колонка shell (AppShellSecondPanel) для раздела community строится по `getSectionFromPath(pathname)`:

- **home** (на `/community`): лента статей, постов, обсуждений, закладки, активные обсуждения.
- **articles:** лента, настройка ленты, тренды, коллекции.
- **posts:** лента, каталог.
- **discussions:** все обсуждения, закладки, мои темы + дерево категорий (каналов).
- **notifications, settings, more:** свои списки пунктов.

Для обсуждений подгружаются категории и отображаются каналы; для постов — подписки на каналы. Это соответствует идее контекстной правой/второй панели (как в анализе analysis-right-panel-telegram-style): контент зависит от раздела. На хабе вторая панель показывает «home» — те же сущности, что и быстрый доступ на самой странице хаба, то есть дублирование ещё и между хабом и второй панелью.

---

## 6. DiscoverSheet и «обнаружение контента»

- **DiscoverSheet:** модальный лист справа с заголовком «Discover» и произвольным `children` (sidebarBlocks).
- В standalone HomePage в Discover отдаются: SidebarMyHubs, SidebarTrending, SidebarTopAuthors, SidebarPopularTags.
- В shell для статей эта функция частично покрыта второй панелью (ссылки на тренды, настройку ленты, коллекции), но единого места «все тренды/теги/авторы» в одном листе в shell нет — нет кнопки Discover и самого sheet.

Если в будущем захочется дать внутри shell один явный «Discover» (как в standalone), сейчас для этого нет точки входа.

---

## 7. Мобильная версия

- **Хаб:** сетка карточек `grid grid-cols-3` — на узком экране три колонки могут быть тесными; тексты описаний уже обрезаны (`line-clamp-2`).
- **Навигация:** нижняя панель (BottomBar) + FAB; левая панель shell уходит в drawer. Вторая панель в drawer показывается при выборе раздела (mobileSelectedSection).
- **Ленты в shell:** один столбец, без левого рельса и без сайдбара; контент на всю ширину. Это согласовано с практикой «на мобиле — одна колонка».

Риски: на хабе три карточки в ряд на малых экранах; быстрый доступ и каналы — длинный вертикальный список без приоритизации (например, «сначала 3–5 каналов», остальное «Показать ещё»).

---

## 8. Доступность и семантика

- DiscoverSheet: `aria-describedby={undefined}` — явно убрано описание; для модальных окон лучше задать краткое описание или `aria-describedby` на контент для скринридеров.
- Хаб: карточки разделов — интерактивные `<Card>` с `onClick`; с точки зрения a11y предпочтительнее ссылки (`<Link>`) или кнопки с явным `aria-label` и фокусом, чтобы и навигация, и контекст были очевидны для клавиатуры и скринридеров.
- Заголовок хаба: один `<h1>`, подзаголовок — текст; структура в целом нормальная, но подзаголовок можно обернуть в элемент, не создающий лишний уровень заголовка.

---

## 9. Best practices (кратко по исследованиям)

- **Landing сообщества (Feverbee, Community Onboarding Report):** чёткий tagline, описание «что это и для кого», USPs, proof points, CTA. Сейчас хаб в основном навигация, а не онбординг/ценность.
- **Контекстная панель (Telegram-style, Horizon, UX Planet):** вторая панель должна меняться по контексту — это в shell соблюдено; дублирование одних и тех же ссылок на хабе и во второй панели увеличивает шум.
- **Application Shell (web.dev):** shell — статичный каркас, контент подгружается внутрь. Это выполнено; но контент внутри shell (хаб vs ленты) имеет разную ширину и разный layout (см. п. 4).
- **Читаемость и ширина (analysis-empty-areas):** для статей/постов ограниченная ширина контента — норма; для списков допустимо шире. Важно единообразие между страницами одного уровня (все ленты ведут себя предсказуемо).

---

## 10. Сводка недостатков

| Область | Недостаток |
|--------|------------|
| **Роль хаба** | Хаб дублирует навигацию shell (рельс + вторая панель) и не выполняет роль landing/онбординга с ценностью и proof points. |
| **Два режима** | Ветки `!insideAppShell` (CommunityLayout, SiteHeader) для страниц /community фактически не используются, усложняют код и поддержку. |
| **Контейнеры** | Разная ширина/классы: хаб max-w-4xl, HomePage без container, Discussions/Posts с container — непоследовательность при переходах. |
| **Trending** | Два входа: «Актуальное» на хабе → `/trending`; вторая панель статей → `/community/articles/trending`; один контент, два URL. |
| **Discover** | В shell нет кнопки Discover и DiscoverSheet; «обнаружение» только через вторую панель, без единого места «всё в одном». |
| **Мобильный хаб** | Три карточки в ряд на малых экранах; быстрый доступ и каналы без приоритизации/сворачивания. |
| **A11y** | Карточки хаба — div/onClick вместо ссылок; DiscoverSheet без описания для скринридеров. |
| **Роутинг** | `/community/explore` редирект на articles/explore — нормально; дублирование `/trending` vs `/community/articles/trending` — нет единого канонического пути под /community. |

---

## 11. Рекомендации (без кода, только направления)

1. **Определить роль хаба:** либо полноценный landing сообщества (ценность, онбординг, proof points, один главный CTA), либо минимальный «обзор» без дублирования второй панели (например только каналы + один блок «Перейти в разделы»). Убрать дублирование одних и тех же ссылок с левым рельсом и второй панелью.
2. **Упростить режимы:** если все точки входа в сообщество всегда идут через AppShell, убрать или вынести в отдельные роуты ветки с CommunityLayout/SiteHeader для HomePage, DiscussionsPage, PostsPage, CommunityHubPage, чтобы не поддерживать два варианта вёрстки в одном компоненте.
3. **Унифицировать контейнеры:** одна схема ширины/отступов для хаба, ленты статей, постов и обсуждений внутри shell (например общий wrapper с единым max-width и padding), с возможностью разной ширины только там, где это обосновано (например чтение статьи).
4. **Один канонический путь для трендов:** выбрать один URL (предпочтительно `/community/articles/trending`), обновить хаб и все ссылки «Актуальное»/«Сводка» на него; при необходимости оставить `/trending` только как редирект.
5. **Discover в shell:** при необходимости единой точки «обнаружить контент» внутри shell — добавить явную кнопку/пункт, открывающий лист или панель с трендами/тегами/авторами (по аналогии с DiscoverSheet), вместо того чтобы полагаться только на вторую панель.
6. **Мобильный хаб:** рассмотреть одну колонку карточек на малых экранах; быстрый доступ и каналы — приоритизация или «Показать ещё» для длинных списков.
7. **Доступность:** карточки хаба — ссылками или кнопками с aria-label; у DiscoverSheet — краткое описание для скринридеров (aria-describedby или скрытый текст).
8. **Документация:** зафиксировать в архитектурном документе, что раздел community всегда рендерится внутри AppShell и что вторая панель является единственным контекстным подменю для этого раздела; описать канонические пути (/community, /community/articles/trending и т.д.).

---

Документ подготовлен как основа для последующего редизайна страницы /community без внесения изменений в код.
