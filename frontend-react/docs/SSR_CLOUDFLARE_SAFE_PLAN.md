# Безопасный переход на SSR для Cloudflare: план и риски

**Дата:** 2025-02  
**Цель:** включить SSR для деплоя на Cloudflare Workers так, чтобы не сломать текущий dev, Tauri и статическую сборку. Основано на анализе проекта, документации Cloudflare (MCP), React Router (Context7), официального шаблона и практик.

**План применён (2025-02):** включён условный SSR в `react-router.config.ts` (`ssr: process.env.CLOUDFLARE === "1" || process.env.CLOUDFLARE === "true"`), плагин Cloudflare с `viteEnvironment: { name: "ssr" }` поставлен **перед** React Router в `vite.config.ts`, добавлены скрипты `dev:cloudflare` и `deploy:cloudflare` в `package.json`. Разделы «Риски» и «Чеклист после изменений» ниже — для последующей проверки.

---

## 1. Когда и что может сломаться

### 1.1 Почему раньше были 500 и гидрация

При **`ssr: true`** и **без** плагина Cloudflare серверный рендер в dev и при сборке идёт в **Node.js**. У вас с этим были проблемы: 500 Internal Server Error, Quirks Mode в Firefox, гидрация не совпадала с серверным HTML, ошибки про `__reactRouterContext` и т.д. Поэтому в проекте стоит **`ssr: false`** — всё работает как SPA, без Node SSR.

### 1.2 Что меняется при включении SSR

- **Официальный сценарий Cloudflare + React Router 7:** SSR выполняется в рантайме **Workers (workerd)**, а не в Node. Плагин Cloudflare поднимает dev и сборку в workerd, поэтому окружение dev и production совпадает.
- **Если включить `ssr: true` глобально** и по-прежнему запускать `npm run dev` **без** Cloudflare:
  - Сервером снова будет **Node** (Vite + React Router).
  - Высокий риск возврата 500, Quirks Mode и гидрации.
- **Если включить `ssr: true` только при сборке/деве под Cloudflare** и оставить SPA для остальных сценариев — текущий workflow (dev, Tauri, статика) не трогаем и ничего не ломаем.

Итог: **да, при неаккуратном включении SSR всё может сломаться.** Риск снимается тем, что SSR включается **только** когда явно собираем/запускаем под Cloudflare (через `CLOUDFLARE=1`), а в остальных случаях остаётся SPA.

---

## 2. Рекомендуемый подход: условный SSR

В одном проекте нужны оба режима:

- **Cloudflare:** SSR в workerd (dev и build с `CLOUDFLARE=1`).
- **Tauri и статика:** SPA (`ssr: false`), как сейчас.

В **react-router.config.ts** нельзя динамически менять конфиг «во время выполнения приложения», но конфиг читается в **момент сборки/запуска dev** — там доступен `process.env`. Поэтому делаем **условный `ssr` от переменной окружения**:

- **`ssr: process.env.CLOUDFLARE === "1"`**  
  - При `CLOUDFLARE=1` → SSR (для Cloudflare).  
  - Без `CLOUDFLARE` (в т.ч. `BUILD_FOR_TAURI=1`) → SPA, текущее поведение сохраняется.

Так ничего не ломается: обычный dev, `build`, `build:tauri` продолжают работать как SPA.

---

## 3. Что нужно сделать по шагам

### 3.1 react-router.config.ts

**Было:** `ssr: false` (жёстко).

**Сделать:** включить SSR только для Cloudflare:

```ts
// ssr только при сборке/деве под Cloudflare (workerd). Иначе SPA — не трогаем Node SSR.
ssr: process.env.CLOUDFLARE === "1",
```

Остальное (appDirectory, buildDirectory, future.v8_viteEnvironmentApi) не менять.

### 3.2 vite.config.ts

1. **Плагин Cloudflare** — при `forCloudflare` передавать окружение `ssr`, как в официальном шаблоне:
   - Заменить `cloudflare()` на `cloudflare({ viteEnvironment: { name: "ssr" } })`.
2. **Порядок плагинов** — в [официальном шаблоне](https://github.com/cloudflare/templates/blob/main/react-router-starter-template/vite.config.ts) Cloudflare идёт **перед** React Router:
   - Сейчас: `vitePluginSSRErrorDoc`, `reactRouter()`, затем при `forCloudflare` — `cloudflare()`.
   - Нужно: при `forCloudflare` ставить **сначала** `cloudflare({ viteEnvironment: { name: "ssr" } })`, **потом** `reactRouter()` (остальные плагины — как есть, порядок между собой по необходимости).

То есть в массиве `plugins` блок с Cloudflare должен быть перед `reactRouter()`.

### 3.3 Скрипты в package.json

- **dev (текущий):** оставить без `CLOUDFLARE` — остаётся SPA, ничего не ломается.
- **Новый скрипт для локальной проверки SSR под Cloudflare:**
  - Например: `"dev:cloudflare": "CLOUDFLARE=1 vite"`  
  - Запуск в workerd, как в проде; используйте его, когда нужно проверить именно Cloudflare SSR.
- **build:** без изменений — `vite build && node scripts/generate-spa-index.js` (SPA).
- **build:tauri:** без изменений — `BUILD_FOR_TAURI=1`, SPA.
- **build:cloudflare:** без изменений — `CLOUDFLARE=1 vite build` (SSR для Workers).
- **Деплой:** после `npm run build:cloudflare` — `npx wrangler deploy` (или отдельный скрипт `deploy:cloudflare`).

### 3.4 workers/app.ts и wrangler.jsonc

- **workers/app.ts** — уже корректно использует `createRequestHandler` из `@react-router/cloudflare`. Не менять.
- **wrangler.jsonc** — уже `main: "workers/app.ts"`. При необходимости позже добавить `assets` (если статика отдаётся через Worker) по [документации Cloudflare](https://developers.cloudflare.com/workers/static-assets/). Для старта можно оставить как есть и ориентироваться на вывод `build:cloudflare`.

### 3.5 Tauri

- Сборка: `build:tauri` без `CLOUDFLARE` → `ssr: false` → только клиентский вывод в `dist/client` + `generate-spa-index.js`. Поведение как сейчас.
- Dev для Tauri: обычный `npm run dev` (SPA) или при желании `dev:cloudflare` — Tauri просто открывает URL, рантайм сервера (Node vs workerd) для него не критичен.

---

## 4. Сводка по рискам и что не ломаем

| Сценарий | ssr (условный) | Плагин Cloudflare | Рантайм сервера | Риск |
|----------|-----------------|-------------------|------------------|------|
| `npm run dev` | false | нет | SPA, без SSR | Нет — как сейчас |
| `npm run dev:cloudflare` | true | да, первым, `viteEnvironment: { name: "ssr" }` | workerd | Нет — это целевой режим для Cloudflare |
| `npm run build` | false | нет | — | Нет — статика, как сейчас |
| `npm run build:tauri` | false | нет | — | Нет — SPA для Tauri |
| `npm run build:cloudflare` | true | да | workerd (сборка) | Нет — единственный путь с SSR |

Если бы сделали **жёстко `ssr: true`** и не трогали скрипты:

- `npm run dev` без Cloudflare перешёл бы на Node SSR → возможны 500 и гидрация (всё может сломаться).
- С условным `ssr: process.env.CLOUDFLARE === "1"` этого не происходит.

---

## 5. Источники и практики

- **Cloudflare:** [React Router (Workers)](https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router/) — dev в workerd, `ssr: true`, плагин Cloudflare; [Vite Environments](https://developers.cloudflare.com/workers/vite-plugin/reference/vite-environments/) — для full‑stack нужно `viteEnvironment: { name: "ssr" }`, плагин Cloudflare **перед** React Router.
- **Официальный шаблон:** [react-router-starter-template](https://github.com/cloudflare/templates/blob/main/react-router-starter-template/vite.config.ts) — порядок: `cloudflare({ viteEnvironment: { name: "ssr" } })`, затем `reactRouter()`.
- **React Router (Context7):** `ssr` в конфиге управляет SSR; по умолчанию `true`; для SPA явно `false`. Условное значение через `process.env` в конфиге — допустимо, т.к. конфиг выполняется при сборке/запуске dev.
- **Практика:** в одном репозитории часто делают условный режим (SPA vs SSR) через переменные окружения при сборке; для Tauri обычно используют SPA-сборку.

---

## 6. Чеклист перед внесением изменений

- [ ] Убедиться, что текущий `npm run dev` и `npm run build` / `npm run build:tauri` работают (база для сравнения).
- [ ] Сделать коммит или ветку до правок.

## 7. Чеклист после изменений

- [ ] `react-router.config.ts`: `ssr: process.env.CLOUDFLARE === "1"`.
- [ ] `vite.config.ts`: при `forCloudflare` использовать `cloudflare({ viteEnvironment: { name: "ssr" } })` и ставить его в `plugins` **перед** `reactRouter()`.
- [ ] В `package.json` добавить `"dev:cloudflare": "CLOUDFLARE=1 vite"` (или аналог).
- [ ] Проверить: `npm run dev` — без изменений (SPA).
- [ ] Проверить: `npm run dev:cloudflare` — поднимается dev в workerd, без 500.
- [ ] Проверить: `npm run build` и `npm run build:tauri` — без регрессий.
- [ ] Проверить: `npm run build:cloudflare` — успешная сборка, затем `npx wrangler deploy` (или через CI).

---

## 8. Краткий итог

- **Да, при неправильном включении SSR всё может сломаться** (Node SSR в dev → 500 и гидрация).
- **Чтобы не ломать:** включать SSR **только** при `CLOUDFLARE=1` (условный `ssr` в `react-router.config.ts`), ставить плагин Cloudflare с `viteEnvironment: { name: "ssr" }` **перед** React Router, для обычного dev и Tauri оставить SPA.
- Опираемся на проект, официальный шаблон Cloudflare, доки Cloudflare (MCP) и React Router (Context7). После этих шагов переход на SSR для Cloudflare делается предсказуемо и без поломки текущих сценариев.
