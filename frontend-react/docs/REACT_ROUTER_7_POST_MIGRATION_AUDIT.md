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
