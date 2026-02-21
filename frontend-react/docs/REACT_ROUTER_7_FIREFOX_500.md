# React Router 7 + Vite: Firefox 500 / SPA-режим

Кратко: это **известная боль** при миграции на RR7 в SPA-режиме. Ниже — что происходит и как это обходят.

## Почему так выходит

1. **Даже при `ssr: false`** RR7 в dev всё равно делает серверный проход для документа (чтобы отдать HTML). Плагин `@react-router/dev` поднимает в серверный бандл код из роутов; если где-то на верхнем уровне модуля есть `window`/`localStorage`/браузерные API — в Node это падает с ошибкой и сервер отдаёт 500.
2. **Firefox vs Chrome**: у Firefox другое разрешение `localhost` (часто IPv6 `::1`), другой порядок запросов и заголовков. Один и тот же код может в Chrome отдавать 200, в Firefox — 500 (или наоборот).
3. **В RR 7.3+** есть фикс [PR #13023](https://github.com/remix-run/react-router/pull/13023): в SPA-режиме в серверный бандл попадает только корневой роут, остальные не подтягиваются — меньше шансов сломаться на `window` в дочерних роутах. У нас стоит 7.13, фикс уже есть.

## Текущая схема (вариант 1: штатный RR)

Документ для всех путей (GET /, GET /pricing и т.д.) отдаёт **React Router Vite plugin**; в HTML инжектируется `__reactRouterContext`, клиент всегда использует **HydratedRouter** и полное дерево file-based маршрутов. Ручной fallback-роутер и раздача статического index.html для всех путей убраны.

## Что сделано в проекте

- В **vite.config.ts**: `dns.setDefaultResultOrder('verbatim')`, **server.host: true**.
- Плагин **vitePluginSSRErrorDoc**: при 500 подменяет тело на HTML с `<!DOCTYPE html>` (Quirks Mode в Firefox) и логирует в терминал; редирект **/favicon.ico** → `/favicon-32x32.png`. Документ не подменяется — запросы идут в RR plugin.

## Что попробовать по шагам

### 1. Перезапуск и адрес

- Полностью остановить dev (`Ctrl+C`), снова: `npm run dev`.
- В **Firefox** открыть **`http://127.0.0.1:5173/`** (не `localhost`). Если с 127.0.0.1 всё ОК — проблема в том, как Firefox ходит на localhost (IPv6/ DNS).

### 2. Посмотреть ошибку в терминале

При 500 в терминале, где крутится `npm run dev`, должны появиться либо:

- `[Vite] 500 at HTTP level; replacing body...` и кусок оригинального тела,  
либо  
- `[Vite SSR/document error]` и стек.

По этому стеку можно искать: какой модуль/роут дергает `window` или другой браузерный API на верхнем уровне.

### 3. Сделать корень и индекс максимально «SSR-safe»

В SPA-режиме сервер всё равно рендерит только корень (root + индексный роут). Нужно, чтобы при первой загрузке не выполнялся код, который обращается к `window`/`document`/`localStorage` на уровне модуля (до рендера).

- В **app/root.tsx** и **app/routes/_index.tsx** (и во всём, что они импортируют напрямую) не дергать `window`/`localStorage` на верхнем уровне.
- В сторах (authStore, themeStore, i18nStore) уже есть проверки `typeof window === 'undefined'` — убедиться, что нет других мест без такой проверки при инициализации.

### 4. Если ничего не помогло: «library mode» (без framework-плагина)

Многие в [обсуждении #12360](https://github.com/remix-run/react-router/discussions/12360) для чистого SPA перешли на **Custom Framework Integration**: без `@react-router/dev` в dev-сервере, с `createBrowserRouter` + `RouterProvider`.

- **Плюсы**: Vite в dev просто раздаёт `index.html` и ассеты; никакого серверного рендера документа → **500 от RR в dev по сути невозможен**. Роутинг и loaders/actions остаются через `react-router`.
- **Минусы**: нужно описать роуты вручную (или сгенерировать конфиг из `app/routes/`), точка входа — один `main.tsx` с `createRoot` + `RouterProvider`, без текущего `entry.client.tsx`/гидрации от RR. Это заметный рефакторинг.

Документация: [React Router — Custom Framework (Data APIs)](https://reactrouter.com/start/data/custom), [createBrowserRouter](https://reactrouter.com/api/data-routers/createBrowserRouter).

## Итог

- **Нет, это не «норма» на 10 часов** — это известные грабли RR7 в SPA-режиме и разное поведение браузеров.
- Сначала: перезапуск, **127.0.0.1** в Firefox, смотреть логи 500 в терминале и почистить корень/индекс от браузерного кода на верхнем уровне.
- Если упрётся в ограничения framework mode — рассматривать переход на library mode (createBrowserRouter + RouterProvider) как стабильный вариант для SPA.
