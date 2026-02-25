# Отчёт: React Router 7 — остаточный долг и best practices

После перехода на React Router 7 и выполнения плана «починить роутинг и убрать костыли» ниже — что осталось в проекте, что считается нормальной практикой, а что можно улучшить. Использованы текущее состояние кодовой базы и актуальные практики сообщества RR7 + Vite.

---

## 1. Итог по роутингу (RR7)

- **Один источник правды:** маршруты задаются только file-based в `app/routes/`. Дублирующего дерева в `entry.client.tsx` нет.
- **entry.client.tsx:** только `HydratedRouter` + `hydrateRoot`; fallback с `createBrowserRouter` удалён.
- **Документ:** отдаёт React Router Vite plugin; в HTML есть `__reactRouterContext`, полное дерево маршрутов работает.

Это соответствует **варианту 1** плана и официальной модели RR7 Framework + SPA (`ssr: false`).

---

## 2. Что осталось и является ли это «костылём»

### 2.1. Плагин `vitePluginSSRErrorDoc` (vite.config.ts)

**Что делает:**

- При ответе с кодом **500** подменяет тело на HTML с `<!DOCTYPE html>` и логирует в терминал.
- Редирект **GET /favicon.ico** → **/favicon-32x32.png** (в начале цепочки middleware).

**Вердикт: не костыль.**

- Без DOCTYPE в 500 Firefox переходит в Quirks Mode; подмена тела — распространённая защита.
- Редирект favicon описан в [REACT_ROUTER_7_FIREFOX_500.md](REACT_ROUTER_7_FIREFOX_500.md) и в плане как «оставить в любом случае».
- В сообществе RR7 (GitHub discussions) при SPA в dev часто оставляют подобные обходы для 500 и favicon.

**Best practice:** оставить как есть. При желании можно вынести в отдельный npm-пакет или переименовать в `vite-plugin-rr7-spa-dev` для ясности.

---

### 2.2. `dns.setDefaultResultOrder("verbatim")` и `server.host: true`

**Вердикт: не костыль.**

- Рекомендованы в документации Vite и в обсуждениях RR7 для стабильной работы в Firefox (localhost / IPv6).
- Стандартная практика для dev-сервера при разном поведении браузеров.

---

### 2.3. root.tsx — отказ от `<Meta />` в Layout

**Что есть:** комментарий «No <Meta /> here: server/client meta output differed and caused "Expected server HTML to contain a matching <meta>" and hydration failure».

**Вердикт: осознанное решение, не костыль.**

- В RR7 SPA при гидрации meta от сервера и от клиента должны совпадать; иначе React выдаёт hydration mismatch.
- Варианты по документации и обсуждениям: не рендерить meta в Layout (как у вас), либо задавать meta только на клиенте (например, через react-helmet-async после гидрации), либо держать минимальный набор в `index.html` (который в Framework mode может перезаписываться сервером).
- У вас title/meta задаются клиентом или из index — это допустимый паттерн для SPA.

**Рекомендация:** при необходимости единого SEO/meta можно позже ввести один источник (например, только client-side Helmet с данными из route `meta`) и не дублировать meta в Layout.

---

### 2.4. root.tsx — inline script отключения Service Worker в dev

**Что есть:** скрипт в `<body>`: при `localhost:5173` снимает регистрацию всех Service Worker’ов.

**Вердикт: лёгкий dev-only workaround.**

- Цель: в dev всегда получать документ с сервера (с `__reactRouterContext`), а не из кэша SW.
- В production (другой host/port) скрипт не срабатывает. Для dev такой приём встречается в проектах с PWA + RR/Remix.

**Рекомендация:** оставить; при желании можно обернуть в `import.meta.env.DEV` или убрать, если позже отключите SW в dev через `devOptions: { enabled: false }` (у вас уже `enabled: false` для PWA, так что скрипт — дополнительная страховка).

---

### 2.5. root.tsx — `suppressHydrationWarning` на `<html>`, `<head>`, `<body>`, обёртке Scripts

**Вердикт: не костыль.**

- Стандартная практика React при SSR/hydration, когда возможны преднамеренные расхождения (тема, порядок скриптов, инлайн-скрипты).
- Документация React и RR это допускает при контролируемых отличиях.

---

### 2.6. react-router.config.ts — комментарий про 500 / Quirks Mode

**Вердикт: не костыль.**

- Комментарий лишь поясняет, зачем выбран `ssr: false` (избежание 500 и Quirks Mode в dev). Конфиг соответствует официальному SPA-режиму.

---

## 3. Best practices (как делают другие и что рекомендует доки)

- **SPA:** `ssr: false` в `react-router.config.ts` — единственный источник настройки; без дублирования роутов в коде. У вас так и есть.
- **Корень и индекс:** в root и в `routes/_index.tsx` (и их прямых импортах) не использовать `window`/`localStorage` на верхнем уровне модуля; только в `clientLoader`/`useEffect` или за `typeof window !== 'undefined'`. У вас сторы и корень соблюдают это.
- **Гидрация:** один entry — `entry.client.tsx` с `HydratedRouter`, без альтернативного роутера. У вас только HydratedRouter.
- **Документ:** в dev документ отдаёт RR Vite plugin (не статический index для всех путей), чтобы в HTML был `__reactRouterContext`. У вас документ не подменяется плагином.
- **Ошибки 500:** при 500 отдавать ответ с `<!DOCTYPE html>`, чтобы не уходить в Quirks Mode. У вас это делает `vitePluginSSRErrorDoc`.
- **Favicon:** не отдавать 500 на `/favicon.ico`; редирект на реальный файл — норма. У вас редирект есть.

Отказ от `<Meta />` в Layout из-за hydration mismatch и использование meta на клиенте/index — распространённый компромисс в RR7 SPA.

---

## 4. Долг, не связанный с RR7 (кратко)

Эти пункты не относятся к переходу на React Router 7, но остаются в проекте:

| Место | Суть | Рекомендация |
|-------|------|--------------|
| `src/data/mockSections.ts`, `feedbackMockData.ts`, `friendsMockData.ts` | TODO: заменить на Supabase/API | По мере появления API убрать моки. |
| `src/stores/localCommentsStore.ts` | Persist с комментарием «remove when replacing with real backend» | После перехода на бэкенд комментариев убрать persist. |
| `src/lib/logger.ts` | TODO: PROD send to Sentry/monitoring | Включить при внедрении Sentry. |
| `src/lib/slate-to-blocknote.ts` | HACK по blockId | Получать стабильные id с бэкенда или по конвенции. |
| `src/components/DevelopmentBanner.tsx` | TODO: удалить перед production | Удалить или скрывать по флагу окружения. |
| `src/pages/FeedbackPage.tsx` | TODO: Replace with API call | Заменить на вызов API. |
| `src/pages/EditArticlePage.tsx`, `CreateArticlePage.tsx` | «Временно отключаем загрузку в наше хранилище» | Либо включить обратно, либо удалить код. |
| `src/components/RichTextEditor.tsx` | Details временно отключен; редактор статей — BlockNote, настройки редактора в `blocknoteEditorSettingsStore`. | Включить Details при готовности; RichTextEditor оставлен с дефолтами на случай будущего использования. |
| `todo.md` | «Отключил trc при билде — небольшой костыль» | Восстановить проверку типов и пофиксить ошибки. |
| `vite.config.ts` | Комментарий «No @vitejs/plugin-react: it duplicates React Refresh with RR's HMR» | Не костыль — следование доке RR (не ставить plugin-react вместе с RR plugin). |

---

## 5. Выводы

- **Специфично RR7/Vite:** явных костылей после плана не осталось. Оставшиеся вещи (плагин 500/DOCTYPE и favicon, dns/host, отказ от Meta в Layout, dev SW unregister, suppressHydrationWarning) являются обоснованными решениями или рекомендуемой практикой.
- **Роутинг:** один источник правды (file-based routes), без дублирования, в рамках варианта 1 плана.
- **Технический долг** в основном в моках, логгере, редакторе и билде (trc) — его имеет смысл закрывать по приоритету, отдельно от RR7.

При необходимости следующий шаг — точечные правки по пунктам из раздела 4 (например, удаление DevelopmentBanner в prod или замена моков на API) по вашим приоритетам.

## 6. Политика навигации и history.back/forward

### 6.1. Общие принципы

- **Единый владелец истории** — React Router.  
  - Не используем монкипатч `window.history.pushState` / `replaceState`.  
  - Любые переходы внутри SPA делаются только через `Link`, `Form`, `navigate` и т.п.
- **Одна «логическая» страница = один шаг истории.**  
  - Лента → статья → редактор → опубликованная статья.  
  - Лента → пост → обсуждение.  
  - После промежуточных/служебных маршрутов (`/forum`, `*_index`, callback’и) используем `replace`, чтобы Back не проходил через них.
- **Back/Forward всегда согласованы с URL и контентом.**  
  - Нет сценариев, где URL меняется, а страница остаётся прежней, или наоборот.

### 6.2. Блокировка навигации при несохранённых данных

- Страницы создания/редактирования статей **не подменяют history**, а используют штатные механизмы:
  - Для `CreateArticlePage` используется `useBlocker` из React Router 7.  
    - При наличии несохранённых изменений (`hasUnsavedChanges`) любые навигации внутри SPA блокируются.  
    - Отображается модалка «несохранённые изменения» (delete / save draft / continue).  
    - По подтверждению навигации вызывается `blocker.proceed()`, и переход завершается без рассинхрона истории.
  - Для перезагрузки/закрытия вкладки используется `beforeunload` (и на Create/Edit, и в черновиках) — это единственное место, где взаимодействуем с нативными диалогами браузера.
- Глобальные перехватчики (`document.addEventListener('click', ...)`) не используются для навигации: вся логика блокировки сосредоточена в компонентах через Router API.

### 6.3. replace vs push

- **Всегда `replace`:**
  - route-модули-алиасы (`forum.tsx` → `/community/articles`, `community.more.tsx` → `/news`, `*_index.tsx` → детализированный маршрут),
  - редиректы после `AuthCallbackPage` (`/auth/callback` → `/onboarding` или сохранённый redirect),
  - ошибки загрузки/доступа при create/edit (не автор статьи, статья не найдена, ошибка загрузки) → возврат на `/community/articles` через `navigate(..., { replace: true })`.
- **Обычный `push`:**
  - Переходы, где пользователь ожидает вернуться кнопкой Back:  
    лента ↔ статья, список ↔ детали, hub ↔ пост ↔ обсуждение и т.п.

### 6.4. Скролл и ScrollRestoration

- В `root.tsx` используется `<ScrollRestoration />` React Router для восстановления позиции скролла при Back/Forward.
- `ArticlePage` при открытии статьи лишь делает `window.scrollTo(0, 0)` по `id`, не меняя `history.scrollRestoration`.  
  Это позволяет:
  - всегда начинать чтение статьи с начала,
  - при этом корректно восстанавливать позицию на предыдущих страницах (лента, списки) через ScrollRestoration.

---

## 7. Карта маршрутов и основных пользовательских сценариев

### 7.1. Основные группы маршрутов

- **Лендинг и маркетинг**
  - `/` — лендинг/маркетинг (`_index.tsx` → `ForumLandingPage`).
  - `/pricing` — страница тарифов (`pricing.tsx` → `PricingPage`).
- **Оболочка AppShell (основное приложение)**
  - `/community` — корневой layout сообщества (`community.tsx` → `AppShellLayout` + `Outlet`).
  - `/community` (index) — хаб/обзор сообщества (`community._index.tsx` → `CommunityHubPage`).
  - `/community/articles` — основная лента контента (`community.articles._index.tsx` → `HomePage`).
  - `/community/articles/:id` — детальная страница статьи (`community.articles.$id.tsx` → `ArticlePage`).
  - `/community/articles/:id/edit` — редактор статьи (`community.articles.$id.edit.tsx` → `EditArticlePage`, под `ProtectedRoute`).
  - `/community/articles/create` — мастер создания статьи (`community.articles.create.tsx` → `CreateArticlePage`, под `ProtectedRoute`).
  - `/community/posts`, `/community/posts/:id`, `/community/posts/catalog` — список и детали постов.
  - `/community/discussions`, `/community/discussions/:id`, `/community/discussions/create` — список, детали и создание обсуждений.
  - `/community/channels`, `/community/channels/:slug`, `/community/channels/create` — каналы/хабы.
  - `/community/settings`, `/community/settings/:section` — настройки приложения.
  - `/community/notifications` — уведомления в оболочке.
  - Соседние разделы, доступные из AppShell: `/reading-list`, `/achievements`, `/trending`, страницы друзей, изменения и др.
- **Информационные разделы внутри AppShell**
  - `/news` — новости (`_appshell.news._index.tsx` → `NewsPage`).
  - `/rules` — правила (`_appshell.rules._index.tsx` → `RulesPage`).
  - `/faq` — FAQ (`_appshell.faq._index.tsx` → `FAQPage`).
  - `/help` — центр помощи/служебная страница (`_appshell.help._index.tsx` → `InDevelopmentPage`).
  - Эти маршруты живут под общим layout’ом `_appshell.tsx` (`AppShellLayout` + `Outlet`).
- **Аутентификация и онбординг**
  - `/auth` — страница логина/регистрации (`auth.tsx` → `AuthPage`).
  - `/auth/callback` — callback от провайдера авторизации (`auth.callback.tsx` → `AuthCallbackPage`).
  - `/auth/desktop-callback` — callback для Tauri/desktop (`auth.desktop-callback.tsx` → `DesktopCallbackPage`).
  - `/onboarding` — онбординг после регистрации (`onboarding.tsx` → `OnboardingPage`).
- **Служебные алиасы и index-маршруты**
  - `/forum` → `/community/articles` (`forum.tsx` → `<Navigate to="/community/articles" replace />`).
  - `/community.more` → `/news` (`community.more.tsx` → `<Navigate to="/news" replace />`).
  - `/settings` → `/community/settings` (`settings.tsx` → `<Navigate to="/community/settings" replace />`).
  - `/notifications` → `/community/notifications` (`notifications.tsx` → `<Navigate to="/community/notifications" replace />`).
  - `*_index.tsx` внутри AppShell (например, `community._index.tsx`, `community.articles._index.tsx`, `settings._index.tsx`) — индексные маршруты секций: представляют реальный контент, но с точки зрения UX считаются «основной» точкой входа в раздел.
- **Правовые и статические страницы**
  - `/legal/privacy` — политика конфиденциальности (`legal.privacy.tsx` → `PrivacyPolicyPage`).
  - `/legal/terms` — условия использования (`legal.terms.tsx` → `TermsOfServicePage`).
  - Дополнительные статические страницы (например, `/developers`, `/networking`, курсы и др.) реализуются отдельными route-модулями и логически относятся к маркетинговому/информационному слою.

### 7.2. Основные пользовательские сценарии и шаги истории

- **Сценарий 1: Лента → статья → редактор → опубликованная статья**
  - Пользователь попадает на `/community/articles` (лента; отдельный шаг истории).
  - Переходит к статье `/community/articles/:id` через обычный `push` (Back должен вернуть на ленту).
  - Из статьи переходит в редактор `/community/articles/:id/edit` (`push`; Back ожидаемо возвращает к статье, пока публикация не завершена).
  - После публикации редактор делает переход на `/community/articles/:id` с `replace: true`, чтобы стек выглядел как «лента → опубликованная статья», а Back не возвращал в мастер.
- **Сценарий 2: Создание статьи из списка/других разделов**
  - Старт из `/community/articles` или другой страницы AppShell (например, `/reading-list`).
  - Переход на `/community/articles/create` (`push`; шаг истории, чтобы Back вернул туда, откуда пользователь пришёл).
  - После успешного создания — редирект на `/community/articles/:id` с `replace: true`, чтобы Back вёл обратно на исходный экран (лента, чтение списка, подборка и т.п.), а не в уже завершённый мастер.
- **Сценарий 3: Защищённые страницы и логин/онбординг**
  - Пользователь пытается открыть защищённый маршрут (например, `/community/articles/create` или `/community/settings/...`) без авторизации.
  - `ProtectedRoute` перенаправляет на `/auth`, сохраняя целевую страницу как redirect-цель.
  - После успешного логина/онбординга цепочка `/auth` → `/auth/callback` → целевой маршрут сворачивается за счёт `replace`, чтобы итоговая история выглядела как «предыдущая страница → целевая страница» без промежуточных `/auth`/`/auth/callback`.
- **Сценарий 4: Статические разделы (Новости, Правила, FAQ, Центр помощи)**
  - Вход с любой страницы на `/news`, `/rules`, `/faq` или `/help` через `push`.
  - Переключение между этими разделами также идёт через `push`, чтобы Back зеркально возвращал по цепочке назад (FAQ → Правила → Новости → предыдущее место).
  - Служебные алиасы (`/community.more` → `/news`) используют `replace`, чтобы Back не вёл на промежуточные alias-URL.

В каждом сценарии отдельно фиксируется, какие URL считаются «логическими» шагами истории (где пользователь ожидает увидеть Back/Forward) и какие маршруты являются служебными и обрабатываются через `replace`.

### 7.3. Визуализация ключевых флоу (Mermaid)

#### 7.3.1. Лента → статья → редактор → опубликованная статья

```mermaid
graph LR
  A[Лента /community/articles] -->|push| B[Статья /community/articles/:id]
  B -->|push| C[Редактор /community/articles/:id/edit]
  C -->|publish + replace| B2[Опубликованная статья /community/articles/:id]
```

- **Back из `B2`** → возвращает на `A` (лента).
- **Back из `C` до публикации** → возвращает на `B` (через логику блокера при грязной форме).

#### 7.3.2. Защищённая страница → логин → целевая страница

```mermaid
graph LR
  P[Предыдущая страница] -->|push| T[Защищённая цель (намерение)]
  T -->|unauth + replace| L[/auth]
  L -->|login success + replace| D[Целевая страница]
```

- В реальной истории пользователь чаще всего движется «P → D», а `/auth` и `/auth/callback` сворачиваются через `replace`, чтобы Back из `D` возвращал к `P`, а не в процесс авторизации.

#### 7.3.3. Новости / Правила / FAQ / Центр помощи

```mermaid
graph LR
  S[Любая страница AppShell] -->|push| N[/news]
  N -->|push| R[/rules]
  R -->|push| F[/faq]
  F -->|push| H[/help]
```

- **Back** последовательно проходит `H → F → R → N → S`, что соответствует ожиданиям при навигации по статическим разделам.

---

## 8. Чек-лист для ревью навигационных изменений

При добавлении новых маршрутов или изменении логики навигации проверяйте:

- [ ] **Редиректы и алиасы**: Если маршрут перенаправляет на другой (например, `/forum` → `/community/articles` или `/auth/callback` → `/target`), используется ли `replace: true`?
- [ ] **Завершение мастеров**: При переходе от создания/редактирования к просмотру результата (Create → View), используется ли `replace: true`, чтобы Back не возвращал в форму?
- [ ] **Обычная навигация**: Для переходов вглубь (Список → Детали) используется ли обычный `push` (без replace)?
- [ ] **Несохранённые данные**:
  - [ ] Используется ли `useBlocker` для блокировки навигации внутри SPA?
  - [ ] Используется ли `beforeunload` для защиты от закрытия вкладки?
  - [ ] **НЕТ** ли попыток патчить `window.history` вручную?
  - [ ] **НЕТ** ли глобальных перехватчиков кликов (`document.addEventListener('click')`) для навигации?
- [ ] **Скролл**:
  - [ ] Полагается ли страница на `<ScrollRestoration />`?
  - [ ] Если используется `window.scrollTo(0, 0)`, это сделано осознанно для сброса скролла при смене контента (например, чтение новой статьи)?
  - [ ] **НЕТ** ли манипуляций с `history.scrollRestoration`?

