# Отчёт: техдолг, временные решения и следующие шаги

**Для кого:** разработчик или другая нейросеть, возвращающаяся к проекту и нуждающаяся в полном контексте.  
**Дата:** 2025-02  
**Проект:** Darandare IT Forum (frontend-react), стек: React 18, Vite, TypeScript, React Router 7, Tauri, Supabase, shadcn/ui, Zustand, TanStack Query.

---

## 1. Назначение документа

В этом файле собрано:

- что уже сделано по интеграции React Router 7 + Tauri и что **не считается костылём**;
- оставшиеся **явные workaround'ы** (с путями к файлам и номерами строк где возможно);
- **общий техдолг** (моки, API, логгер, временно отключённые фичи);
- **рекомендуемые следующие шаги** (быстрые правки vs задачи на потом).

Связанные документы в `frontend-react/docs/`:

- `REMAINING_DEBT_CHECKLIST.md` — чеклист по RR7+Tauri и общему техдолгу (краткий).
- `REACT_ROUTER_7_TAURI_ANALYSIS_AND_DEBT.md` — исторический разбор миграции (в начале блок «Актуальность»).
- `SPA_HYDRATION_ISSUE.md` — про гидрацию SPA (исторический, помечен).
- `REACT_ROUTER_7_FIREFOX_500.md` — про 500/Quirks в Firefox и плагин vitePluginSSRErrorDoc.

---

## 2. Текущее состояние: React Router 7 + Tauri

### 2.1. Что сделано и не трогать

| Компонент | Файл | Состояние |
|-----------|------|-----------|
| Точка входа клиента | `app/entry.client.tsx` | Только `hydrateRoot(document, <StrictMode><HydratedRouter /></StrictMode>)`. Нет Tauri-флагов, нет createRoot, нет плашек «Tauri dev». Ранний `void import('@/lib/supabase')` для OAuth. При ошибке гидрации — вывод сообщения в `#root`. |
| Конфиг Vite | `vite.config.ts` | Убран плагин `vitePluginInjectSpaClearScript`, нет подмены HTML по `?tauri=1`. Есть `vitePluginSSRErrorDoc` (при 500 отдаёт HTML с DOCTYPE, редирект favicon) — это нормальная конфигурация. Для Tauri: `base: './'`, отключение Workbox. |
| Конфиг Tauri | `src-tauri/tauri.conf.json` | `devUrl: "http://localhost:5173"` без параметров. |
| Корневой layout | `app/root.tsx` | Единый Layout: полный документ (html, head, body), прелоадер и тема из `app/critical-head-content.ts`. `suppressHydrationWarning` на html/head/body и обёртке Scripts — рекомендуемая практика RR при гидрации. |
| Критичный контент | `app/critical-head-content.ts` | Экспорт `THEME_SCRIPT` и `PRELOADER_STYLES`; используется в root.tsx и может дублироваться в index.html. |
| Tauri: OAuth, deep link | `src/lib/tauri.ts`, `src/api/auth.ts` | Логика `isTauriApp`, `openInSystemBrowser`, deep link — нужная функциональность, не костыли. |
| DevelopmentBanner | `src/components/DevelopmentBanner.tsx` | В production возвращает `null` (import.meta.env.PROD). |
| .env.example | `frontend-react/.env.example` | Комментарии приведены в соответствие с hydrateRoot; неиспользуемая VITE_SPA_MODE убрана. |

### 2.2. Оставшиеся явные workaround'ы (задокументированы)

#### A. swapIlInHash / ensureTauriAssetCopies (Tauri build)

- **Файл:** `frontend-react/scripts/generate-spa-index.js`
- **Строки:** 18–41 (комментарий на 18, функция swapIlInHash 19–20, ensureTauriAssetCopies 22–41).
- **Суть:** В некоторых окружениях Tauri WebView запрашивает чанки с подменёнными символами I/l в хеше имени файла → 404 → отдача index.html как «скрипта» → wrong MIME → перезагрузка. Обход: дублирование ассетов с вариантом хеша (swap I↔l).
- **Действие:** Оставить, пока проблема воспроизводится. В коде есть комментарий. Удалять только после проверки билда без дублирования.

#### B. fixManifestAssetPaths

- **Файл:** тот же `scripts/generate-spa-index.js`, строки 44–56.
- **Суть:** Замена `./assets/` на `/assets/` в manifest-чанках, чтобы dynamic import работал при `base: './'` (preview, Tauri).
- **Действие:** Стандартная необходимость при таком base, не костыль — оставить.

#### C. Дублирование прелоадера (три места)

Разметка и стили прелоадера заданы в нескольких местах:

| Место | Файл | Что там |
|-------|------|--------|
| 1 | `app/critical-head-content.ts` | `PRELOADER_STYLES` (одна строка CSS). Разметка прелоадера — в `app/root.tsx` (строки 78–80): `<div id="app-preloader">` + `.preloader-logo`. |
| 2 | `scripts/generate-spa-index.js` | Константы `PRELOADER_STYLES` и `PRELOADER_DIV` (строки 65–89). Комментарий: «Must match app/critical-head-content.ts + root.tsx Layout». |
| 3 | `frontend-react/index.html` | Свой блок стилей и `<div id="app-preloader">` в body (для начальной отдачи Vite). В начале файла комментарий про синхрон с root.tsx. |

**Действие:** Сейчас — синхронизация вручную по комментариям. Опционально: один источник истины (например, экспорт из `critical-head-content.ts` в формате, пригодном для Node-скрипта — отдельный .js или генерация при сборке), чтобы generate-spa-index и index.html не дублировали строки.

---

## 3. Общий техдолг (не RR7/Tauri)

### 3.1. Моки и API

| Что | Файлы | Строки / примечание | Действие |
|-----|-------|----------------------|----------|
| Мок секций (Networking, Courses, Developers) | ~~`src/data/mockSections.ts`~~ (удалён) | — | Больше не используется; при необходимости — API. |
| Мок друзей | `src/data/friendsMockData.ts` | Аналогично | То же. |
| Мок фидбека | `src/data/feedbackMockData.ts` | Аналогично | То же. |
| Отправка фидбека | `src/pages/FeedbackPage.tsx` | Комментарии «TODO: Replace with API call» (напр. ~145, ~605) | Реализовать вызов API (Supabase или свой бэкенд). |
| Настройки (приватность / уведомления) | Локали | `src/locales/ru.json`: 2674, 2686 — «TODO: подключить к настройкам конфиденциальности в backend» и «синхронизировать переключатели уведомлений с настройками пользователя в backend». `src/locales/en.json`: 2687, 2699 — те же TODO. | 1) Заменить текст на пользовательский без слова «TODO» (например «Настройки сохранены»). 2) Отдельной задачей — подключить переключатели к бэкенду. |

### 3.2. Инфраструктура и утилиты

| Что | Файл | Строки / примечание | Действие |
|-----|------|----------------------|----------|
| Логгер в production | `src/lib/logger.ts` | Комментарии про отправку в Sentry/мониторинг в PROD (~15, ~19) | В prod помимо console — интеграция с Sentry (или другим мониторингом). |
| Комментарии: локальный стор | `src/stores/localCommentsStore.ts` | Комментарий (~83): при замене на реальный бэкенд убрать слой persist | После появления API комментариев — перейти на него и при необходимости убрать/упростить persist. |
| Legacy в теме | `src/theme/themeStoreUtils.ts` | «Legacy fallback: add a temporary attribute» (~311) | При рефакторе темы — убрать временный атрибут и упростить логику. |

### 3.3. Временно отключённые или диагностические фичи

| Что | Файл | Строки / примечание | Действие |
|-----|------|----------------------|----------|
| Блок Details в редакторе | `src/components/RichTextEditor.tsx` | «Details временно отключен» (~845) | Включить обратно при необходимости. |
| Drag-and-drop в редакторе | `src/components/RichTextEditor.tsx` | «временно для диагностики» (~1303) | Оставить для диагностики или оформить как полноценную фичу. |
| Toggle в smart-input | `src/extensions/smart-input.ts` | «Toggle временно отключен» (~20) | Включить при необходимости. |
| Якоря при конвертации | `src/lib/slate-to-blocknote.ts` | TODO (~92): извлекать [ANCHOR:id] и использовать как blockId | Реализовать при доработке конвертера. |

---

## 4. Рекомендуемые следующие шаги

### 4.1. Быстрые и безопасные (когда будет время)

1. **Локали**  
   В `ru.json` и `en.json` заменить строки с «TODO: … backend» для `preferencesSavedDescription` на нейтральные подписи (например «Настройки сохранены» / «Settings saved»), чтобы пользователь не видел TODO.
2. **Один источник истины для прелоадера**  
   Вынести стили и HTML-строку прелоадера в один модуль; generate-spa-index и при необходимости index.html брать оттуда (или генерировать при сборке). Это уменьшит риск рассинхрона. Учесть: generate-spa-index — Node.js, не может импортировать .ts напрямую; нужен общий .js или генерация на этапе build.
3. **DevelopmentBanner**  
   Если баннер в dev больше не нужен — удалить компонент и все использования. Если нужен только для отладки — оставить как есть.

### 4.2. По приоритету позже

- **Высокий:** Фидбек (API в FeedbackPage), замена моков на Supabase/API, подключение настроек приватности/уведомлений к бэкенду.
- **Средний:** Логгер → Sentry в prod, переход комментариев на реальный API, упрощение themeStoreUtils при рефакторе тем.
- **Низкий:** Включение обратно Details/Toggle в редакторе/smart-input, доработка якорей в slate-to-blocknote.

### 4.3. Не трогать как «костыли»

- `suppressHydrationWarning` в root.tsx.
- `vitePluginSSRErrorDoc`, Tauri OAuth/deep link в tauri.ts и auth.ts.
- `forTauri` / `base` / PWA-stub в vite.config.
- swapIlInHash — пока воспроизводится 404 в Tauri, оставить с текущим комментарием.

---

## 5. Ключевые пути к файлам (для поиска)

```
frontend-react/
├── app/
│   ├── entry.client.tsx      # точка входа, hydrateRoot + HydratedRouter
│   ├── root.tsx              # Layout, прелоадер, suppressHydrationWarning
│   └── critical-head-content.ts  # THEME_SCRIPT, PRELOADER_STYLES
├── scripts/
│   └── generate-spa-index.js  # post-build: прелоадер, swapIlInHash, fixManifestAssetPaths
├── index.html                # оболочка Vite, дублирует тему/прелоадер
├── vite.config.ts            # vitePluginSSRErrorDoc, base, forTauri
├── src/
│   ├── lib/
│   │   ├── logger.ts          # TODO Sentry в prod
│   │   ├── tauri.ts          # isTauriApp, OAuth, deep link
│   │   └── slate-to-blocknote.ts  # TODO якоря
│   ├── api/auth.ts           # Tauri OAuth
│   ├── data/
│   │   ├── friendsMockData.ts
│   │   └── feedbackMockData.ts
│   ├── stores/localCommentsStore.ts
│   ├── theme/themeStoreUtils.ts
│   ├── pages/FeedbackPage.tsx
│   ├── components/
│   │   ├── DevelopmentBanner.tsx
│   │   └── RichTextEditor.tsx
│   └── extensions/smart-input.ts
├── src-tauri/tauri.conf.json
└── docs/
    ├── REMAINING_DEBT_CHECKLIST.md
    ├── REACT_ROUTER_7_TAURI_ANALYSIS_AND_DEBT.md
    ├── SPA_HYDRATION_ISSUE.md
    └── TECH_DEBT_AND_NEXT_STEPS_REPORT.md  # этот файл
```

---

## 6. Краткий итог для нейросети

- **RR7 + Tauri:** интеграция приведена к эталону (hydrateRoot, единый Layout, без подмены HTML и флагов в entry). Остаётся один явный workaround: swapIlInHash в generate-spa-index.js; дублирование прелоадера в трёх местах — опционально свести к одному источнику.
- **Общий техдолг:** моки (mockSections удалён; friendsMockData, feedbackMockData), фидбек и настройки без API, логгер без Sentry в prod, localCommentsStore и themeStoreUtils — всё с явными TODO/комментариями в коде. Временно отключены Details, Toggle в smart-input; в RichTextEditor и slate-to-blocknote есть мелкие TODO.
- **Что делать первым при возврате к задаче:** открыть этот файл и REMAINING_DEBT_CHECKLIST.md; по необходимости — секции 3 и 4 с путями и номерами строк; при изменении прелоадера — пост-билд источник: scripts/preloader-snippet.js (используется generate-spa-index.js); для гидрации — critical-head-content.ts и root.tsx (должны соответствовать snippet по комментариям).
