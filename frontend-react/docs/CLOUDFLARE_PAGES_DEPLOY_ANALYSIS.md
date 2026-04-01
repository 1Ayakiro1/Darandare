# Глубокий анализ: деплой Darandare на Cloudflare Pages

**Дата:** 2025-02  
**Цель:** подготовка к деплою frontend-react на Cloudflare Pages без написания кода — только анализ проекта, документации, практик и инструментов (MCP Cloudflare, Context7, веб).

---

## 1. Резюме для принятия решений

- **Текущий проект готов к статическому деплою на Cloudflare Pages:** сборка `npm run build` выдаёт SPA в `dist/client`; пост-скрипт `generate-spa-index.js` дополняет index.html (прелоадер, пути). Код менять не обязательно.
- **Рекомендуемый путь:** Cloudflare Pages + Git (GitHub/GitLab), Root directory = `frontend-react`, Build output directory = **`dist/client`** (не `dist` — у React Router 7 клиентский вывод в подпапке).
- **Критично:** задать в Pages Environment variables все нужные `VITE_*` для Production (и при необходимости Preview); добавить продакшен-URL в Supabase Redirect URLs; не коммитить секреты.
- **Важно по .gitignore:** в корне репозитория в `.gitignore` указаны `.env` и `frontend-react/.env` — секреты из `.env` в Git не попадают. В `frontend-react/.gitignore` строки для `.env` закомментированы — при работе только из корня репо это не мешает, но при `git add` из папки `frontend-react` стоит убедиться, что `frontend-react/.env` не трекается.
- **SSR (Workers) сейчас не нужен для первого деплоя:** сценарий с `build:cloudflare` и `workers/app.ts` — для будущего SSR на Workers; для «просто выложить SPA» достаточно статики в Pages.

---

## 2. Состояние проекта (что уже есть)

### 2.1 Сборка и вывод

| Параметр | Значение | Источник |
|----------|----------|----------|
| Режим | SPA, `ssr: false` | `react-router.config.ts` |
| Build directory (RR) | `dist` | `react-router.config.ts` → buildDirectory: 'dist' |
| Фактический вывод статики | **`dist/client`** | React Router 7 при `ssr: false` кладёт клиентский артефакт в `<buildDirectory>/client` |
| Команда сборки | `npm run build` → `vite build && node scripts/generate-spa-index.js` | `package.json` |
| Альтернатива (Tauri) | `npm run build:tauri` | Та же цепочка с `BUILD_FOR_TAURI=1`, base `./`; для Pages не использовать |
| Альтернатива (SSR) | `npm run build:cloudflare` | `CLOUDFLARE=1` + `@cloudflare/vite-plugin`, выход под Workers; для первого деплоя не использовать |

Итог: для Cloudflare Pages указываем **Build output directory = `dist/client`**. Стандартный Vite без RR7 отдаёт в `dist` — у нас иначе из-за RR7.

### 2.2 Vite и плагины

- **base:** при обычном `npm run build` (без Tauri) в `vite.config.ts` используется `base: '/'` — подходит для Pages (корень домена).
- **Плагин Cloudflare** (`@cloudflare/vite-plugin`) подключается только при `CLOUDFLARE=1`, т.е. при `npm run build:cloudflare`. Для статического деплоя через Pages Git он не задействован.
- **PWA (Workbox):** включён при `command === 'build' && !forTauri`. На Pages статика с `navigateFallback: "/index.html"` корректна для SPA.
- **generate-spa-index.js:** после `vite build` дописывает в `dist/client/index.html` прелоадер (если его ещё нет), правит пути в manifest для `base: '/'`. Для Tauri дополнительно делается замена путей и I/l workaround — при сборке для Pages (`npm run build`) флаг `BUILD_FOR_TAURI` не ставится, поведение для Pages подходящее.

### 2.3 Переменные окружения (VITE_*)

Vite вшивает в бандл только переменные с префиксом `VITE_`. Они задаются **на этапе сборки**; в Cloudflare Pages их нужно указать в **Settings → Environment variables** (Production и при необходимости Preview).

Сводка по коду и типам (`src/vite-env.d.ts`, использование в `src/`):

| Переменная | Назначение | Обязательность для прода |
|------------|------------|---------------------------|
| `VITE_SUPABASE_URL` | URL проекта Supabase | **Да** |
| `VITE_SUPABASE_ANON_KEY` | Публичный anon-ключ Supabase | **Да** |
| `VITE_FRONTEND_URL` | URL фронта для OAuth redirect (Supabase, Tauri) | **Да** — в проде должен быть итоговый URL сайта (например `https://<project>.pages.dev`) |
| `VITE_STORAGE_PROVIDER` | `supabase` или `r2` | Опционально (по умолчанию из .env) |
| `VITE_R2_S3_ENDPOINT`, `VITE_R2_ACCESS_KEY_ID`, `VITE_R2_SECRET_ACCESS_KEY`, `VITE_R2_BUCKET_NAME`, `VITE_R2_PUBLIC_URL` | R2 storage | Нужны, если используется R2 |
| `VITE_TURNSTILE_ENABLED` | Вкл/выкл Turnstile | Опционально |
| `VITE_TURNSTILE_SITE_KEY` | Ключ Turnstile | Нужен, если Turnstile включён |
| `VITE_BILLING_SUPPORT_EMAIL` | Email поддержки биллинга | Опционально |
| `VITE_IMGBB_API_KEY` | ImgBB (если используется) | По необходимости |
| `VITE_API_BASE_URL` | В типах помечен deprecated (бэкенд — Supabase) | Не использовать |

Чувствительные значения (anon key, R2 keys, Turnstile secret и т.п.) в Dashboard лучше помечать как **Encrypted** (секреты).

### 2.4 Существующий отчёт и чеклист

В проекте уже есть **`docs/CLOUDFLARE_PAGES_DEPLOYMENT_REPORT.md`**: там корректно описаны статический деплой, Root directory = `frontend-react`, Build command = `npm run build`, Build output directory = `dist/client`, SPA-режим (не добавлять 404.html), переменные, Supabase Redirect URLs, монорепо, Direct Upload. Текущий анализ это подтверждает и дополняет ссылками на доки и MCP.

---

## 3. Документация Cloudflare (MCP и веб)

### 3.1 Build configuration

- **Источник:** [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/) (через MCP plugin-cloudflare-cloudflare-docs).
- Build command задаётся пользователем; сборка считается успешной по exit code 0. Build directory — куда смотреть для загрузки артефактов.
- В пресетах Cloudflare для **React (Vite)** указано: Build command = `npm run build`, Build directory = **`dist`**. Для нашего проекта из-за React Router 7 нужно указывать **`dist/client`**, а не `dist`.
- **Root directory:** если репозиторий — монорепо, в настройках проекта Pages задаётся Root directory (например `frontend-react`). Тогда `npm install` и `npm run build` выполняются из этой папки.

### 3.2 Serving Pages: SPA

- **Источник:** [Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/) (получено через fetch).
- **SPA:** если в корне вывода **нет** файла `404.html`, Pages считает проект single-page application и для навигационных запросов по неизвестным путям отдаёт корень (фактически отдаётся `index.html`). Маршрутизацией занимается React Router на клиенте.
- В нашем билде `404.html` в `dist/client` не создаётся — ничего добавлять не нужно; SPA-режим будет работать, в том числе при прямых переходах и обновлении страницы на вложенных путях.
- **Важно:** не добавлять в вывод сборки `404.html` для «красивой страницы 404» — иначе Pages отключит SPA-поведение. Страницу «не найдено» лучше реализовать маршрутом внутри React Router.

### 3.3 Vite 3 на Pages (официальный гайд)

- **Источник:** [Deploy a Vite 3 project](https://developers.cloudflare.com/pages/framework-guides/deploy-a-vite3-project/) (fetch).
- Рекомендации: Build command = `npm run build`, Build output directory = `dist`. Для нашего RR7-проекта — **`dist/client`**.
- Деплой через Dashboard: Workers & Pages → Create application → Pages → Import from Git → указать репозиторий, в Build settings задать команду и **директорию вывода `dist/client`**, Production branch (например `main`).

### 3.4 Monorepos

- **Источник:** [Monorepos](https://developers.cloudflare.com/pages/configuration/monorepos/) (fetch).
- Поддерживается несколько проектов из одного репозитория; у каждого свой Root directory и при необходимости свой Build command / Build output directory.
- Для Darandare: один проект Pages, Root directory = `frontend-react`, Build output directory = `dist/client`. При желании можно настроить Build watch paths, чтобы не собирать при изменениях вне `frontend-react`.

### 3.5 Single-page application (Workers)

- **Источник:** MCP search (Workers SPA).
- Для **Workers** с статикой описан режим `not_found_handling: "single-page-application"` в wrangler (все навигационные запросы без совпадения с ассетом → index.html). Для **Pages** с Git такой конфиг не нужен: SPA-режим включается автоматически при отсутствии `404.html` в выводе (см. выше).

### 3.6 Node.js и образ сборки

- В документации упоминается дефолтная Node в образе (например 12.18.0 в старых материалах); актуальные образы поддерживают новее. Версию можно зафиксировать через **NODE_VERSION** или файлы **`.nvmrc`** / **`.node-version`** в Root directory.
- Рекомендация: в `frontend-react` добавить `.nvmrc` с нужной версией (например `20` или `22`), чтобы сборка на Pages использовала совместимый Node (Vite 7, текущие зависимости).

---

## 4. Как делают другие и лучшие практики

### 4.1 React Router 7 + Cloudflare

- В веб-поиске: для статического SPA с React Router 7 достаточно `ssr: false` в конфиге; сервер должен отдавать один index.html на все пути (Cloudflare Pages так и делает при отсутствии 404.html). Некоторые сценарии используют Cloudflare Workers для SSR (отдельная настройка wrangler, entry.server и т.д.) — для первого деплоя не обязательно.
- Вывод: наш вариант (статический SPA на Pages, `ssr: false`, `dist/client`) соответствует типичному подходу «RR7 SPA на Pages».

### 4.2 Vite + Cloudflare Pages (общее)

- Стандарт: Build command = `npm run build`, Build output = `dist`. У нас — `dist/client` из-за RR7.
- Framework preset в Dashboard: можно выбрать «None» или подходящий (например Vue/React), но **Build output directory вручную переопределить на `dist/client`**.

### 4.3 Секреты и переменные

- Секреты не коммитить; только в Dashboard (или в защищённых переменных CI). В проекте корневой `.gitignore` уже исключает `.env` и `frontend-react/.env`.
- `VITE_*` — не секреты в строгом смысле (попадают в клиентский бандл), но anon key и подобное лучше не светить в открытом виде; в Dashboard их можно пометить Encrypted для ограничения доступа.

### 4.4 OAuth (Supabase)

- В Supabase (Authentication → URL Configuration) в **Redirect URLs** обязательно добавить продакшен-URL: `https://<project-name>.pages.dev/**` и при наличии кастомного домена — `https://<your-domain>/**`. Иначе редирект после логина вернёт ошибку.

---

## 5. Инструменты: MCP Cloudflare и плагин

### 5.1 Что использовалось

- **plugin-cloudflare-cloudflare-docs:** `search_cloudflare_documentation` — семантический поиск по продуктам (Pages, Workers, R2, и т.д.). Использовался для: build configuration, output directory, environment variables, SPA fallback, Serving Pages.
- **Результаты:** подтвердили необходимость явно задавать Build output directory; для нашего стека это `dist/client`. SPA-режим описан в Serving Pages (отсутствие 404.html).

### 5.2 Другие MCP Cloudflare (кратко)

- **plugin-cloudflare-cloudflare-builds:** логи и статус сборок **Workers**, не Git-based сборок Pages. Для деплоя через Git полезнее смотреть Deployments в Dashboard Pages.
- **plugin-cloudflare-cloudflare-observability:** логи/метрики Workers. Пригодятся, если позже появятся Pages Functions или отдельный Worker.
- **plugin-cloudflare-cloudflare-bindings:** настройка R2, KV, D1 и т.д. для Workers/Pages Functions. Для чистого статического SPA не обязательны; при подключении R2 через Worker/Functions — понадобятся.

### 5.3 Context7

- Планировалось уточнить по React Router 7 деплой (resolve-library-id + query-docs). Для статического SPA достаточно официальной доки RR (SPA mode) и уже имеющегося в проекте отчёта; при переходе на SSR/Workers имеет смысл снова запросить Context7 по `@react-router/cloudflare`.

---

## 6. Расхождения и риски

### 6.1 Build output directory: `dist` vs `dist/client`

- В пресетах Cloudflare и в гайде по Vite указан вывод в `dist`. У нас из-за React Router 7 клиентский артефакт лежит в **`dist/client`**. Если в Pages указать `dist`, загрузятся не те файлы (например без index.html в корне вывода) и сайт не откроется. **Обязательно указать `dist/client`.**

### 6.2 .gitignore в frontend-react

- В `frontend-react/.gitignore` строки для `.env` закомментированы. В корне репо в `.gitignore` перечислены `.env` и `frontend-react/.env`, поэтому репозиторий не должен содержать `frontend-react/.env`. Перед деплоем стоит проверить: `git status` из корня и при необходимости `git check-ignore frontend-react/.env`.

### 6.3 Node version

- В документации Cloudflare упоминается настройка версии Node (NODE_VERSION, .nvmrc). Текущий проект не фиксирует версию в репо. Рекомендация: добавить в `frontend-react` файл `.nvmrc` (например `20`) для предсказуемой сборки на Pages.

### 6.4 build:cloudflare и статический деплой

- `npm run build:cloudflare` включает `@cloudflare/vite-plugin` и готовит сборку под Workers (SSR). Для **статического** деплоя на Pages используется обычный `npm run build` (без CLOUDFLARE=1). Не путать команды в настройках Pages: должна быть именно `npm run build`.

---

## 7. Чеклист перед первым деплоем (сводка)

- [ ] Репозиторий подключён к Cloudflare Pages (Git integration).
- [ ] **Root directory** = `frontend-react` (если фронт в подпапке).
- [ ] **Build command** = `npm run build`.
- [ ] **Build output directory** = **`dist/client`** (не `dist`).
- [ ] **Environment variables** (Production, при необходимости Preview): все нужные `VITE_*` (минимум: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_FRONTEND_URL` = итоговый URL сайта; при использовании R2/Turnstile — соответствующие переменные).
- [ ] В Supabase (Redirect URLs) добавлен продакшен URL (`https://<project>.pages.dev/**` и кастомный домен при наличии).
- [ ] Убедиться, что `.env` не в Git (корневой `.gitignore`).
- [ ] Не добавлять в вывод сборки `404.html` (оставить SPA-режим Pages).
- [ ] По желанию: в `frontend-react` добавить `.nvmrc` с версией Node (например `20`).

После первого деплоя проверить: главная, переходы по путям, обновление страницы на вложенном пути, логин/логаут через Supabase, при необходимости загрузка файлов (R2).

---

## 8. Источники

- Проект: `frontend-react/vite.config.ts`, `react-router.config.ts`, `package.json`, `scripts/generate-spa-index.js`, `docs/CLOUDFLARE_PAGES_DEPLOYMENT_REPORT.md`, `src/vite-env.d.ts`, использование `import.meta.env.VITE_*` в `src/`.
- Cloudflare: MCP plugin-cloudflare-cloudflare-docs (search_cloudflare_documentation); страницы developers.cloudflare.com (Build configuration, Serving Pages, Monorepos, Deploy a Vite 3 project).
- Веб: поиск по Cloudflare Pages + Vite SPA, React Router 7 + Cloudflare Pages static SPA, monorepo root directory.
- Workers/SPA: MCP search (single-page application, not_found_handling).

---

## 9. Что не делали (как и запрошено)

- Код не писали и не меняли.
- Только анализ: проект, документация, практики, MCP Cloudflare и веб-поиск. Следующий шаг — настройка проекта в Dashboard (и при желании добавление `.nvmrc`) и первый деплой по чеклисту выше.
