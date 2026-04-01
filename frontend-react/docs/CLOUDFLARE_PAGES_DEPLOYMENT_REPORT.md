# Отчёт: деплой Darandare (React/Vite) на Cloudflare Pages

**Цель:** развернуть фронтенд Darandare на Cloudflare Pages с учётом текущего стека (React Router 7, Vite, Supabase, R2, Turnstile), best practices и возможностей плагина Cloudflare.

> **Глубокий анализ (2025-02):** см. **[CLOUDFLARE_PAGES_DEPLOY_ANALYSIS.md](./CLOUDFLARE_PAGES_DEPLOY_ANALYSIS.md)** — разбор проекта, документации Cloudflare (в т.ч. через MCP), практик, рисков и чеклист без написания кода. Этот файл остаётся пошаговой инструкцией и чеклистом; анализ дополняет его контекстом и источниками.

---

## 1. Текущее состояние проекта

### 1.1 Стек и сборка

| Элемент | Значение |
|--------|----------|
| Фреймворк | React 18 + React Router 7 + Vite 7 |
| Режим | SPA (`ssr: false` в `react-router.config.ts`) |
| Скрипт сборки | `npm run build` → `vite build && node scripts/generate-spa-index.js` |
| Выход статики | **`dist/client`** (index.html + JS/CSS/assets) |
| Монополь | Репозиторий может быть монорепо; фронт в `frontend-react/` |

Важно: React Router 7 с `buildDirectory: 'dist'` и ваш пост-скрипт генерируют итоговый SPA в **`dist/client`**, а не в `dist`. Для Cloudflare Pages нужно указывать именно эту папку как Build output directory.

### 1.2 Два варианта деплоя на Cloudflare

В проекте уже заложены два пути:

1. **Статический SPA (рекомендуется для старта)**  
   Текущий `npm run build`: статика в `dist/client`, без серверного рендера. Идеально для Cloudflare Pages в режиме «только статика».

2. **SSR через Workers**  
   `npm run build:cloudflare` + `workers/app.ts` + `@react-router/cloudflare`: полноценный SSR на Cloudflare Workers. Требует отдельной настройки (wrangler, Pages with Functions или отдельный Worker). Для первого деплоя логичнее начать с варианта 1.

В этом отчёте фокус на **статическом деплое на Cloudflare Pages** (вариант 1). Вариант 2 можно описать отдельно при необходимости.

---

## 2. Что нужно для деплоя на Cloudflare Pages

### 2.1 Обязательные шаги (без кода)

- **Подключить репозиторий к Pages**  
  Dashboard → Workers & Pages → Create application → Pages → Connect to Git (GitHub/GitLab). Выбрать репозиторий Darandare.

- **Корневая директория (Root directory)**  
  Если фронт лежит в подпапке (например, `frontend-react/`), в настройках проекта указать **Root directory** = `frontend-react`. Тогда и `npm install`, и `npm run build` будут выполняться из этой папки.

- **Build command**  
  ```bash
  npm run build
  ```  
  Оставлять как есть (Vite + generate-spa-index).

- **Build output directory**  
  ```text
  dist/client
  ```  
  Не `dist`: у вас финальный SPA (включая `index.html`) лежит в `dist/client`.

- **Production branch**  
  Обычно `main` или `master`. Остальные ветки дают preview deployments (отдельные URL на `*.pages.dev`).

После первого Save and Deploy Pages сам установит зависимости, соберёт проект и зальёт содержимое `dist/client` в CDN. Сайт будет доступен по `https://<project-name>.pages.dev`.

### 2.2 SPA и 404

- У Cloudflare Pages по умолчанию включён **SPA-режим**: если в корне вывода **нет** файла `404.html`, то все неизвестные пути отдаются как корень (фактически отдаётся `index.html`), и маршрутизацией занимается React Router.
- В проекте **нет** `404.html` в выводе — ничего менять не нужно, SPA будет работать (включая прямые переходы по URL и обновление страницы).

Источник: [Serving Pages — Single-page application (SPA) rendering](https://developers.cloudflare.com/pages/configuration/serving-pages/).

### 2.3 Переменные окружения (критично)

Vite вшивает в бандл только переменные с префиксом **`VITE_`** (`import.meta.env.VITE_*`). Их нужно задать в Cloudflare Pages на этапе **сборки** (Build), иначе приложение не получит URL/ключи Supabase, R2 и т.д.

В проекте используются (по коду и `.env`):

| Переменная | Назначение | Обязательность для продакшена |
|------------|------------|-------------------------------|
| `VITE_SUPABASE_URL` | URL проекта Supabase | **Да** |
| `VITE_SUPABASE_ANON_KEY` | Публичный anon-ключ Supabase | **Да** |
| `VITE_FRONTEND_URL` | URL фронта для OAuth redirect (Supabase) | **Да** (prod URL) |
| `VITE_STORAGE_PROVIDER` | `supabase` или `r2` | Опционально (по умолчанию можно оставить как в .env) |
| `VITE_R2_S3_ENDPOINT` | R2 S3-совместимый endpoint | Нужно при использовании R2 |
| `VITE_R2_ACCESS_KEY_ID` | R2 API токен | Нужно при использовании R2 |
| `VITE_R2_SECRET_ACCESS_KEY` | R2 Secret | Нужно при использовании R2 |
| `VITE_R2_BUCKET_NAME` | Имя бакета R2 | Нужно при использовании R2 |
| `VITE_R2_PUBLIC_URL` | Публичный URL R2 (кастомный домен или *.r2.dev) | Нужно при использовании R2 |
| `VITE_TURNSTILE_ENABLED` | Вкл/выкл Turnstile | Опционально |
| `VITE_TURNSTILE_SITE_KEY` | Ключ Turnstile | Нужно, если Turnstile включён |
| `VITE_BILLING_SUPPORT_EMAIL` | Email поддержки биллинга | Опционально |

Где задать: **Workers & Pages → ваш проект → Settings → Environment variables**. Добавить переменные для **Production** (и при необходимости для Preview). Указать те же имена, что в таблице; значения — продакшен (не подставлять локальные секреты из `.env` в репозиторий).

Важно:

- **`VITE_FRONTEND_URL`** в продакшене должен быть итоговый URL сайта, например `https://your-project.pages.dev` или кастомный домен. Иначе OAuth redirect после логина через Supabase уйдёт не туда.
- Секреты (R2, anon key) в Git не коммитить; только в Dashboard (или в защищённых переменных CI, если позже будете деплоить через Wrangler/API).

### 2.4 Supabase: разрешённые URL для OAuth

В Supabase Dashboard (Authentication → URL Configuration) в **Redirect URLs** нужно добавить:

- `https://<project-name>.pages.dev/**`
- При добавлении кастомного домена — `https://<your-domain>/**`

Иначе редирект после логина Supabase вернёт ошибку.

### 2.5 Монополь и триггеры сборки

- В настройках проекта Pages можно указать **Root directory** = `frontend-react`, тогда контекст сборки — только эта папка.
- По желанию можно настроить **Build watch paths**, чтобы не собирать проект при изменениях только в других частях репозитория (см. [Monorepos](https://developers.cloudflare.com/pages/configuration/monorepos/) и [Build watch paths](https://developers.cloudflare.com/pages/configuration/build-watch-paths/)).

---

## 3. Рекомендации и доработки (без обязательного кода)

### 3.1 Не добавлять `404.html`

- Если позже добавить в вывод сборки файл **`404.html`**, Pages отключит SPA-режим и начнёт отдавать реальные 404 для неизвестных путей, что сломает клиентский роутинг.
- Для кастомной страницы «не найдено» достаточно обрабатывать соответствующий маршрут внутри React Router (у вас уже есть роутинг), не добавляя физический `404.html` в `dist/client`.

### 3.2 Секреты и .env

- Файл `.env` с ключами не должен попадать в Git. Проверить наличие `frontend-react/.env` в `.gitignore`.
- В Cloudflare задавать только нужные для сборки переменные; чувствительные — помечать как **Encrypted** (секреты) в Dashboard.

### 3.3 Кэш и заголовки

- Pages по умолчанию отдаёт статику с подходящими Cache-Control и ETag; для SPA обычно ничего не нужно менять.
- При необходимости кастомных заголовков (безопасность, CORS и т.д.) можно добавить файл **`_headers`** в каталог, который копируется в вывод (например, в `public/`, если он попадает в `dist/client`). Формат см. в [Headers](https://developers.cloudflare.com/pages/configuration/headers/).

### 3.4 Редиректы

- Для обычного SPA редиректы чаще не нужны: всё ведёт на один `index.html`.
- Если появятся старые URL (например, после переименования путей), можно добавить **`_redirects`** в тот же каталог, что и итоговый вывод (или в `public/`, если он копируется в корень вывода). Формат: [Redirects](https://developers.cloudflare.com/pages/configuration/redirects/).

### 3.5 Node.js на сборке

- В Build image по умолчанию используется актуальная LTS Node (например, 22.x). При необходимости зафиксировать версию: в Root directory положить `.nvmrc` или `.node-version` с нужной версией Node (например, `20` или `22`). См. [Build image](https://developers.cloudflare.com/pages/configuration/build-image/).

### 3.6 Preview deployments

- Для веток, отличных от production, Pages создаёт отдельные preview-URL с уникальным хостом. По умолчанию на них ставится **X-Robots-Tag: noindex**, чтобы превью не индексировались. Дополнительно ничего делать не обязательно.

---

## 4. Альтернатива: деплой через Wrangler (CLI)

- Можно не использовать Git integration, а деплоить собранный вывод вручную:
  - Локально: `cd frontend-react && npm run build`.
  - Залить содержимое `dist/client` через **Direct Upload** в Dashboard или через **Wrangler** (например, `npx wrangler pages deploy dist/client --project-name=...`).
- Для автоматизации (например, из GitHub Actions) понадобятся API token и, при необходимости, переменные окружения в CI. Документация: [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), [Wrangler pages deploy](https://developers.cloudflare.com/workers/wrangler/commands/#deploy-1).

Такой способ не отменяет необходимость задать те же `VITE_*` на момент сборки (в CI или локально перед `npm run build`).

---

## 5. Чек-лист перед первым деплоем

- [ ] Репозиторий подключён к Cloudflare Pages (Git integration).
- [ ] Root directory = `frontend-react` (если фронт в подпапке).
- [ ] Build command = `npm run build`.
- [ ] Build output directory = `dist/client`.
- [ ] В Settings → Environment variables заданы для Production (и при необходимости Preview):
  - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  - `VITE_FRONTEND_URL` = итоговый URL сайта (например `https://<project>.pages.dev`)
  - При использовании R2: `VITE_R2_*` и `VITE_STORAGE_PROVIDER=r2`
  - При использовании Turnstile: `VITE_TURNSTILE_ENABLED`, `VITE_TURNSTILE_SITE_KEY`
- [ ] В Supabase (Redirect URLs) добавлен продакшен URL (и кастомный домен, если есть).
- [ ] `.env` не коммитится в Git (проверить `.gitignore`).
- [ ] В проекте нет `404.html` в выводе (оставляем SPA-режим Pages).

После первого деплоя проверить: открытие главной, переход по внутренним путям, обновление страницы на вложенном пути, логин/логаут через Supabase, загрузка файлов (если используется R2). **Если загрузка в R2 из браузера блокируется с ошибкой CORS**, настрой CORS на бакете по инструкции **[R2_CORS_SETUP.md](./R2_CORS_SETUP.md)**.

---

## 6. Плагин Cloudflare (MCP) и дальнейшее использование

- **Документация:** `search_cloudflare_documentation` — поиск по продуктам (Pages, Workers, R2, Turnstile и т.д.).
- **Сборки Workers:** плагин Cloudflare Builds даёт доступ к логам и статусу сборок Workers (отдельно от Pages Git builds).
- **Observability:** логи и метрики Workers (если позже будете использовать Pages Functions или отдельный Worker).
- **Bindings:** настройка R2, KV, D1 и т.д. для Workers/Pages Functions.

Для **статического** деплоя на Pages основное — корректные Build settings и переменные окружения в Dashboard; MCP удобен для проверки доков и, в будущем, для деплоя через API/Wrangler и отладки.

---

## 7. Краткая сводка

| Параметр | Значение |
|----------|----------|
| Root directory | `frontend-react` (если монорепо) |
| Build command | `npm run build` |
| Build output directory | `dist/client` |
| Режим SPA | По умолчанию (не добавлять 404.html) |
| Секреты | Только в Dashboard / CI, не в Git |
| OAuth | Добавить prod URL в Supabase Redirect URLs |

Дополнительная настройка проекта для **статического** деплоя на Cloudflare Pages не обязательна: достаточно корректно указать директории и переменные в Dashboard. Код менять не требуется; при необходимости позже можно добавить `_headers` или `_redirects` и зафиксировать Node через `.nvmrc`.
