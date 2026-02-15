# Aetheris Community Platform

Платформа для сообщества разработчиков: статьи, курсы, нетворкинг, геймификация.

## Структура проекта

```
Aetheris-web/
├── frontend-react/           # React SPA
│   ├── src/
│   │   ├── api/             # Supabase: articles, auth, bookmarks, collections, comments, drafts, follow, gamification, notifications, profile
│   │   ├── components/     # UI (ArticleCard, RichTextEditor, SiteHeader/Footer, shadcn/ui, …)
│   │   ├── pages/          # Страницы приложения
│   │   ├── stores/         # Zustand
│   │   ├── lib/            # supabase, utils, upload, logger, …
│   │   ├── extensions/     # TipTap
│   │   ├── locales/        # en, ru
│   │   └── types/
│   ├── supabase-migrations/
│   ├── public/
│   └── package.json
├── .github/workflows/       # CI: сборка frontend, деплой на Render
└── README.md
```

Backend — **Supabase** (Auth, PostgreSQL, Storage, RPC). Отдельного backend-репозитория в проекте нет.

## Стек

- **UI:** React 18, TypeScript, Vite 7, React Router 6  
- **Компоненты:** shadcn/ui (Radix), Tailwind CSS, Lucide  
- **Редактор:** TipTap (ProseMirror)  
- **Состояние:** Zustand, TanStack React Query  
- **Backend:** Supabase (Auth, DB, Storage, RPC)

## Быстрый старт

```bash
cd frontend-react
npm install
cp .env.example .env   # или env.example (в нём есть переменные R2)
```

В `.env` обязательно:

```env
VITE_SUPABASE_URL=https://ваш-проект.supabase.co
VITE_SUPABASE_ANON_KEY=ваш-anon-key
```

Запуск в режиме разработки:

```bash
npm run dev
```

Приложение: `http://localhost:5173`

## Переменные окружения

Шаблон: `frontend-react/.env.example` или `frontend-react/env.example` (в `env.example` также R2).

**Обязательные:**

- `VITE_SUPABASE_URL` — URL проекта Supabase  
- `VITE_SUPABASE_ANON_KEY` — anon key

**По необходимости:**

- `VITE_FRONTEND_URL` — URL фронтенда (редиректы OAuth и т.п.)
- `VITE_IMGBB_API_KEY` — загрузка изображений через ImgBB
- `VITE_R2_*`, `VITE_STORAGE_PROVIDER` — Cloudflare R2 вместо Supabase Storage (см. `env.example`)

## Команды

```bash
npm run dev      # Dev‑сервер :5173
npm run build    # Production‑сборка
npm run preview  # Просмотр сборки
npm run start    # Раздача dist через Express (server.js)
npm run lint     # ESLint
```

## Деплой

- **Render (Static Site):** `Build Command` — `cd frontend-react && npm install && npm run build`, `Publish Directory` — `frontend-react/dist`. В настройках сборки задать `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`.
- **GitHub Actions:** при `push` в `main` выполняется сборка frontend; артефакт в `frontend-react/dist/`.
- **Свой сервер:** `npm run build` и раздача `dist/` (Nginx/Apache или `npm run start`). Для SPA: `try_files $uri $uri/ /index.html`; в `frontend-react/public/_redirects` уже есть `/* /index.html 200`.

## База данных и миграции

Схема и RPC в Supabase. SQL‑миграции лежат в `frontend-react/supabase-migrations/` (таблицы, `search_articles`, `get_article_with_details`, `toggle_bookmark`, `toggle_follow`, геймификация, коллекции и т.д.). Применять через Supabase Dashboard или CLI.

## Десктоп (Tauri)

Приложение можно собирать и запускать как десктоп через [Tauri 2](https://v2.tauri.app/).

**Требования:** [Rust](https://www.rust-lang.org/) и системные зависимости по [документации Tauri](https://v2.tauri.app/start/prerequisites/).

Из **корня репозитория**:

```bash
npm install
npm run dev    # запуск приложения (поднимается Vite, открывается окно Tauri)
npm run build  # сборка бинарника в src-tauri/target/release/
```

**Авторизация в десктопе:** в **Supabase Dashboard** откройте Authentication → URL Configuration → **Redirect URLs** и добавьте `com.aetheris.forum://auth/callback`. Без этого URL вход через Google/GitHub в Tauri-приложении не сработает.

## Возможности

- Статьи: создание, редактирование, поиск, фильтры, пагинация, карточки (default / line / square)
- Аутентификация: email/пароль, OAuth (Google, GitHub)
- Комментарии, лайки/дизлайки, закладки, подписки
- Коллекции, геймификация (уровни, достижения, стрики)
- Темная тема, i18n (EN/RU), адаптивная вёрстка

## Лицензия

MIT
