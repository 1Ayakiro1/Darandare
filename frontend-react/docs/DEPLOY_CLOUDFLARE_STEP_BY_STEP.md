# Деплой Darandare на Cloudflare — пошаговая инструкция

Пошаговый гайд: от регистрации в Cloudflare до первого рабочего деплоя твоего приложения (React Router 7 + SSR на Workers). Опирается на документацию Cloudflare (в т.ч. MCP), best practices и текущую настройку проекта.

---

## Шаг 0. Что уже есть в проекте

- **Стек:** React 18, Vite 7, React Router 7, Supabase, shadcn/ui.
- **Режим деплоя:** Cloudflare Workers с SSR (серверный рендер в workerd).
- **Команды:**
  - `npm run build:cloudflare` — сборка под Cloudflare.
  - `npm run deploy:cloudflare` — сборка + деплой через Wrangler.
- **Конфиг:** `wrangler.jsonc` (имя Worker: `aetheris-web`, entry: `workers/app.ts`, `compatibility_date` ≥ 2024-09-23 и `nodejs_compat` для SSR).

Тебе не нужно создавать новый Worker через C3 — проект уже настроен. Нужно только аккаунт Cloudflare и авторизация Wrangler.

---

## Шаг 1. Где взять аккаунт Cloudflare

1. Открой в браузере: **[https://dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up)**  
   Или страницу именно для Workers/Pages: **[https://dash.cloudflare.com/sign-up/workers-and-pages](https://dash.cloudflare.com/sign-up/workers-and-pages)**.
2. Введи **Email** и **Пароль**, нажми **Create Account**.
3. Подтверди почту по ссылке из письма от Cloudflare.
4. (Рекомендуется) Включи двухфакторную аутентификацию: Dashboard → профиль (иконка справа) → My Profile → Authentication.

После этого у тебя есть аккаунт. Домен покупать не нужно — Worker можно сразу раздавать на бесплатный поддомен `*.workers.dev`.

---

## Шаг 2. Установить Wrangler (если ещё не стоит)

В проекте Wrangler уже есть в `devDependencies`. Проверь, что он доступен:

```bash
cd frontend-react
npx wrangler --version
```

Если команда не найдена — установи зависимости:

```bash
npm install
```

Дальше все команды запускай из папки `frontend-react`.

---

## Шаг 3. Войти в Cloudflare через Wrangler (логин)

1. В терминале из папки `frontend-react` выполни:

```bash
npx wrangler login
```

2. Откроется браузер с страницей Cloudflare. Разреши доступ Wrangler к аккаунту (OAuth).
3. После успешного входа в терминале можно проверить:

```bash
npx wrangler whoami
```

Должны отобразиться твой email и Account ID. Если видишь их — авторизация прошла.

**Если браузера нет (сервер/CI):** используй [API Token](https://developers.cloudflare.com/workers/wrangler/configuration/#api-tokens): создай токен в Dashboard → Workers & Pages → Overview → Get your API token, затем задай переменные окружения `CLOUDFLARE_ACCOUNT_ID` и `CLOUDFLARE_API_TOKEN` и снова запускай `wrangler deploy`.

---

## Шаг 4. Поддомен workers.dev (один раз)

При первом деплое Wrangler может спросить про поддомен `*.workers.dev`:

1. Зайди в Dashboard: **[Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages)**.
2. В правой колонке найдите блок **Get your API token** / настройки Workers. Там же обычно есть пункт про **workers.dev subdomain**.
3. Если поддомен ещё не задан — зарегистрируй его (например, `mycompany` → твои Worker’ы будут доступны как `https://aetheris-web.mycompany.workers.dev`). В интерфейсе Cloudflare это делается один раз для аккаунта.

Либо при первом `wrangler deploy` Wrangler сам предложит открыть страницу для выбора поддомена — следуй подсказкам в терминале.

---

## Шаг 5. Переменные окружения для продакшена (Supabase и др.)

Приложение использует переменные `VITE_*` — они подставляются в код **на этапе сборки**. Для продакшена нужны «продакшен»-значения.

1. В корне `frontend-react` создай файл **`.env.production`** (или скопируй с `.env.example` и переименуй/заполни).
2. Укажи в нём минимум:
   - `VITE_SUPABASE_URL` — URL твоего Supabase-проекта (тот же или отдельный для прода).
   - `VITE_SUPABASE_ANON_KEY` — anon-ключ Supabase.
   - `VITE_FRONTEND_URL` — **URL, на котором будет открываться приложение после деплоя**, например:
     - `https://aetheris-web.<ТВОЙ_ПОДДОМЕН>.workers.dev`
     - Или свой домен, если потом привяжешь его к Worker.
   - Остальные `VITE_*` (R2, Turnstile, API base и т.д.) — по необходимости, как в `.env.example`.

При запуске `npm run build:cloudflare` Vite подхватит `.env.production` и встроит эти значения в бандл. **Не коммить `.env` и `.env.production` с реальными ключами** — они должны быть в `.gitignore`.

---

## Шаг 6. Сборка под Cloudflare

В папке `frontend-react`:

```bash
npm run build:cloudflare
```

Сборка идёт с `CLOUDFLARE=1`, включается SSR и плагин Cloudflare. Итог — артефакты для Workers. Если сборка прошла без ошибок — переходи к деплою.

---

## Шаг 7. Деплой на Cloudflare

Та же папка `frontend-react`:

```bash
npx wrangler deploy
```

Или одной командой (сборка + деплой):

```bash
npm run deploy:cloudflare
```

В конце Wrangler выведет URL вида:

```text
Published aetheris-web
  https://aetheris-web.<ТВОЙ_ПОДДОМЕН>.workers.dev
```

Открой этот URL в браузере — должно открыться твоё приложение (с SSR).

Если при первом заходе видишь ошибку 523 — подожди 1–2 минуты и обнови страницу (часто бывает при первом деплое на workers.dev).

---

## Шаг 8. Что делать дальше

- **Кастомный домен:** в Dashboard → Workers & Pages → твой Worker → Settings → Domains & Routes — добавь свой домен (домен должен быть добавлен в Cloudflare).
- **Переменные/секреты в рантайме:** если понадобятся секреты не из сборки, а в рантайме Worker’а: `npx wrangler secret put ИМЯ_ПЕРЕМЕННОЙ` или в Dashboard → Worker → Settings → Variables and Secrets.
- **Автодеплой из Git:** [Cloudflare Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) — подключи репозиторий, укажи команду сборки `npm run build:cloudflare` и команду деплоя `npx wrangler deploy` (или оставь дефолт, если он совпадает).

---

## Краткий чеклист (без пояснений)

1. Зарегистрироваться: [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up).
2. `cd frontend-react` → `npx wrangler login` → авторизоваться в браузере.
3. При необходимости задать/зарегистрировать поддомен workers.dev в Dashboard.
4. Создать `.env.production` с `VITE_SUPABASE_*`, `VITE_FRONTEND_URL` (URL будущего деплоя) и остальными нужными `VITE_*`.
5. `npm run build:cloudflare`.
6. `npx wrangler deploy` (или `npm run deploy:cloudflare`).
7. Открыть выданный URL и при необходимости настроить домен/секреты/CI.

---

## Полезные ссылки (документация Cloudflare)

- [Get started with Workers (Wrangler)](https://developers.cloudflare.com/workers/get-started/guide/) — первый Worker, логин, деплой.
- [Create account](https://developers.cloudflare.com/fundamentals/account/create-account/) — создание аккаунта.
- [Wrangler login](https://developers.cloudflare.com/workers/wrangler/commands/#login) — авторизация.
- [workers.dev subdomain](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) — поддомен workers.dev.
- [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) — `wrangler.jsonc`, обязательные поля `name`, `main`, `compatibility_date`.

В проекте также см. `docs/SSR_CLOUDFLARE_SAFE_PLAN.md` — риски и чеклист по SSR и Cloudflare.
