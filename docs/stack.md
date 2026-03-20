Стек, инструменты и технологии:

Node.js
npm
TypeScript
React
React DOM
React Router 7
react-router
@react-router/dev
@react-router/fs-routes
@react-router/node
@react-router/cloudflare
Vite
vite-plugin-pwa
PWA / Workbox
@cloudflare/vite-plugin
Cloudflare Workers
Cloudflare Pages
wrangler
Tauri 2
@tauri-apps/cli
Tauri deep-link
JavaScript (ESM)
@supabase/supabase-js
Supabase
Supabase Storage
Cloudflare R2
S3-compatible API
@aws-sdk/client-s3
@aws-sdk/s3-request-presigner
Tailwind CSS
tailwindcss
postcss
autoprefixer
@tailwindcss/typography
tailwindcss-animate
tailwind-merge
class-variance-authority
clsx
dark mode (class-based)
shadcn/ui
Radix UI
@radix-ui/react-accordion
@radix-ui/react-alert-dialog
@radix-ui/react-avatar
@radix-ui/react-checkbox
@radix-ui/react-collapsible
@radix-ui/react-dialog
@radix-ui/react-dropdown-menu
@radix-ui/react-hover-card
@radix-ui/react-label
@radix-ui/react-popover
@radix-ui/react-radio-group
@radix-ui/react-scroll-area
@radix-ui/react-select
@radix-ui/react-separator
@radix-ui/react-slider
@radix-ui/react-slot
@radix-ui/react-switch
@radix-ui/react-tabs
@radix-ui/react-toolbar
@radix-ui/react-tooltip
Zustand
TanStack Query
@tanstack/react-query
TanStack Table
@tanstack/react-table
motion
framer-motion
sonner
nanoid
date-fns
@floating-ui/dom
@phosphor-icons/react
cmdk
vaul
react-helmet-async
lottie-react
simple-icons
recharts
react-grid-layout
react-easy-crop
DnD-kit
@dnd-kit/core
@dnd-kit/sortable
@dnd-kit/utilities
TipTap
@tiptap/react
@tiptap/starter-kit
@tiptap/suggestion
@tiptap/extension-character-count
@tiptap/extension-code-block-lowlight
@tiptap/extension-color
@tiptap/extension-details
@tiptap/extension-drag-handle
@tiptap/extension-highlight
@tiptap/extension-image
@tiptap/extension-link
@tiptap/extension-placeholder
@tiptap/extension-text-align
@tiptap/extension-text-style
@tiptap/extension-typography
@tiptap/extension-underline
lowlight
highlight.js
dompurify
@types/dompurify
isbot
platejs
@platejs/basic-nodes
@platejs/link
@platejs/media
BlockNote
@blocknote/core
@blocknote/react
@blocknote/shadcn
@blocknote/xl-multi-column
@blocknote/code-block
@blocknote/mantine
@marsidev/react-turnstile
scripts/generate-spa-index.js
critical-head-content.ts
eslint
@types/node
@types/react
@types/react-dom
@types/react-grid-layout
@typescript-eslint/eslint-plugin
@typescript-eslint/parser
eslint-plugin-react-hooks
eslint-plugin-react-refresh
@vitejs/plugin-react
@playwright/test
@testing-library/react
@testing-library/jest-dom
@testing-library/dom
jsdom
express
patch-package
Vitest
Playwright
GitHub Actions
actions/checkout
actions/setup-node
Render
tsc
vite.optimize-deps-include.ts
frontend-react/r2-cors.json

Функционал в этом проекте (кратко, по назначению):

Vite собирает SPA, внедряет критичный `theme`/`preloader` контент через `critical-head-content.ts`, а также поддерживает разные режимы сборки (Cloudflare Worker и Tauri) в `vite.config.ts`.
React Router обеспечивает маршрутизацию (в т.ч. в Cloudflare-режиме через пакеты `@react-router/cloudflare`), а `generate-spa-index.js` после сборки дописывает preloader и чинит пути ассетов для Tauri/SPA.
Supabase (`@supabase/supabase-js`) используется как клиент для работы с REST/Auth и (типизированного) доступа к данным; типы и обработка ошибок вынесены в `frontend-react/src/lib/supabase.ts`.
Tauri оборачивает фронтенд в desktop-приложение (`src-tauri/tauri.conf.json`), а `tauri.ts` обеспечивает корректную обработку deep-link/OAuth-redirect (чтобы Supabase редиректил обратно на реальный http(s) origin, а не `tauri://`).
Cloudflare (Workers + Turnstile + R2) используется для серверной части/хостинга и защиты: Turnstile — антибот/капча, R2 — хранение медиа, при этом `r2-cors.json` служит базой для CORS, без которого загрузки из браузера ломаются.
TanStack Query отвечает за запросы/кеширование данных, Zustand — за локальные состояния (например, темы), а Radix UI/shadcn/ui дают доступные UI-примитивы.
Редакторы контента: TipTap (с набором `@tiptap/*` и sanitization через `dompurify`/`isbot`) и Plate/BlockNote (через `platejs` + `@blocknote/*`) используются для создания/редактирования постов/статей.
Инструменты качества: ESLint + TypeScript (через `tsc --noEmit`) для типизации/линтинга, Vitest + Testing Library + jsdom для unit/component-тестов, Playwright для E2E.
Деплой: GitHub Actions собирает фронтенд и пушит артефакты на Render (pipeline в `.github/workflows/deploy.yml`), а Cloudflare-режим использует `wrangler` (скрипты проекта).
