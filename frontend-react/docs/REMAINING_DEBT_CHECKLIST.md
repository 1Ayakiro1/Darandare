# Чеклист: что осталось для снятия костылей и техдолга

**Дата:** 2025-02  
**Контекст:** После приведения RR7 + Tauri к эталону (hydrateRoot, единый Layout, без подмены HTML и флагов в entry) — что ещё стоит сделать.

> **Полный контекст для другой нейросети/разработчика:** см. **[TECH_DEBT_AND_NEXT_STEPS_REPORT.md](./TECH_DEBT_AND_NEXT_STEPS_REPORT.md)** — детальный отчёт с путями к файлам, номерами строк, разделением «что не трогать» / workaround'ы / общий техдолг и рекомендуемые следующие шаги.

---

## Уже сделано (не трогать)

- **entry.client.tsx** — только `hydrateRoot(document, <HydratedRouter />)`, без Tauri-флагов, без createRoot, без плашек «Tauri dev».
- **vite.config.ts** — убран `vitePluginInjectSpaClearScript`, нет подмены HTML по `?tauri=1`.
- **tauri.conf.json** — `devUrl: "http://localhost:5173"` без параметра.
- **root.tsx** — единый Layout (полный документ), прелоадер и тема из `critical-head-content.ts`.
- Логика Tauri (OAuth, openInSystemBrowser, deep link) в `tauri.ts` / `auth.ts` — это не костыли, а нужная функциональность.

---

## 1. Мелкие правки (низкий приоритет)

| Что | Где | Статус |
|-----|-----|--------|
| Устаревший комментарий про createRoot + VITE_SPA_MODE | `.env.example` | **Сделано:** комментарий обновлён под hydrateRoot, неиспользуемая переменная убрана. |

---

## 2. Post-build скрипт (средний приоритет)

| Что | Где | Оценка | Действие |
|-----|-----|--------|----------|
| **swapIlInHash** / **ensureTauriAssetCopies** | `scripts/generate-spa-index.js` | Техдолг: обход 404 из-за путаницы I/l в хешах в Tauri WebView. | **Сделано:** добавлен явный комментарий в коде. При желании в отдельном билде можно проверить, воспроизводится ли 404 без дублирования. |
| **fixManifestAssetPaths** | Там же | Workaround: `./assets/` → `/assets/` для preview/Tauri. | Стандартная необходимость при `base: './'`; оставить. |
| Дублирование прелоадера | `generate-spa-index.js` (PRELOADER_*) vs `app/critical-head-content.ts` + `root.tsx` | Два источника одних и тех же стилей/разметки. | **Сделано:** в скрипте добавлен комментарий «Must match app/critical-head-content.ts + root.tsx Layout». |

---

## 3. suppressHydrationWarning в root.tsx

| Что | Оценка | Действие |
|-----|--------|----------|
| `suppressHydrationWarning` на `<html>`, `<head>`, `<body>`, обёртке `<Scripts />` | Рекомендуемая практика в RR при идентичном серверном/клиентском дереве с мелкими отличиями (Links/Scripts). | Не считать костылём; оставить. Если когда-то уйдёте с гидрации всего документа — можно пересмотреть. |

---

## 4. Документация (низкий приоритет)

| Файл | Проблема | Действие |
|------|----------|----------|
| `docs/REACT_ROUTER_7_TAURI_ANALYSIS_AND_DEBT.md` | Описывает старое состояние (createRoot, ?tauri=1, vitePluginInjectSpaClearScript, sessionStorage, плашки). | **Сделано.** |
| `docs/SPA_HYDRATION_ISSUE.md` | Упоминает createRoot, ?tauri=1, подмену HTML. | **Сделано.** |

---

## 5. Общий техдолг (не связанный с RR7/Tauri)

Эти пункты — не костыли интеграции RR7+Tauri, а обычные TODO по фичам и бэкенду:

| Что | Где | Действие |
|-----|-----|----------|
| Mock-данные | ~~`src/data/mockSections.ts`~~ (удалён), `friendsMockData.ts`, `feedbackMockData.ts` | TODO: заменить на Supabase/API. |
| DevelopmentBanner | `src/components/DevelopmentBanner.tsx` | **Сделано:** скрыт в production (import.meta.env.PROD). |
| API-вызовы | `FeedbackPage.tsx` (отправка фидбека) | TODO: подключить к бэкенду. Настройки уведомлений (preferences/notifications) — **сделано:** таблица `notification_preferences`, API, триггеры. |
| Логгер | `src/lib/logger.ts` | TODO: в prod отправлять в Sentry/мониторинг. |
| localCommentsStore | Комментарий про замену на реальный бэкенд. | Оставить как напоминание. |
| themeStoreUtils | «Legacy fallback: add a temporary attribute» | При рефакторе тем — упростить. |

---

## 6. Итог по приоритетам

- **Уже сделано:** правка `.env.example`, комментарии в `generate-spa-index.js` (I/l workaround, соответствие root/critical-head), блоки актуальности в `REACT_ROUTER_7_TAURI_ANALYSIS_AND_DEBT.md` и `SPA_HYDRATION_ISSUE.md`, DevelopmentBanner скрыт в production.
- **Не трогать как «костыли»:** suppressHydrationWarning, vitePluginSSRErrorDoc, Tauri OAuth/deep link в `tauri.ts`/`auth.ts`, `forTauri`/`base`/PWA-stub в vite — это нормальная конфигурация.
- **Отдельные задачи (фичи/бэкенд):** моки, логгер/Sentry, фидбек и т.д. — вести по общему бэклог-листу.

После этих шагов интеграция RR7 + Tauri считается без оставшихся костылей; остаётся только явно задокументированный workaround в post-build скрипте (I/l) и при необходимости один источник истины для прелоадера (комментарий или вынос в общий модуль).
