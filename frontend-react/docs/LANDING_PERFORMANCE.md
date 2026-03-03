# Лендинг форума — производительность

## Скролл-поворот геро-карточки

Анимация поворота карточки при скролле (**useScroll** + **useTransform** → `rotateX`/`rotateY`) **почти не бьёт по производительности**:

- Motion при возможности использует **ScrollTimeline** (аппаратное ускорение, без JS на каждый скролл).
- Свойства передаются в **transform** — композитор рисует слой без перерисовки layout/paint.
- При **prefers-reduced-motion** поворот отключён (карточка не крутится).

## Что реально грузит лендинг

1. **SplittingText** — каждый символ/слово = отдельный `motion.span` и своя анимация. В герое оставлен только для заголовка и подзаголовка (первый экран). В секциях Features и Final CTA текст обычный, без разбиения по словам.
2. **Marquee** — CSS `transform: translateX`, анимация 40s. Уже дёшево; при `prefers-reduced-motion` анимация отключена.
3. **Blur** — декоративные `blur-2xl` (hero blob и др.) дороже всего по paint. Оставлены только там, где нужны для визуала.
4. **Hero title** — градиент + `background-clip: text` + анимация shimmer. Может давать лишний paint; при reduced-motion отключено в CSS.

## Что сделано для оптимизации

- Скролл-поворот карточки отключается при `useReducedMotion()`.
- SplittingText используется только в герое (title + description); в Features и Final CTA — обычные элементы.
- На мобиле в marquee меньше тегов (`marqueeTagKeys.slice(0, 14)`), меньше DOM.
- Видео в Features подгружается только по клику на Play — до этого нет запросов.

## Медленная загрузка на мобильных — анализ и решение (2026-02-28)

### Симптом

iPhone 15 Pro (A17 Pro) — прелоадер «висит» ~10 с. На десктопе загрузка мгновенная.

### Почему мощный iPhone медленнее ноутбука?

Причина не в процессоре, а в **движке JavaScript**:

| | Desktop Chrome | Mobile Safari |
|---|---|---|
| JS-движок | V8 (Google) | Nitro (Apple/WebKit) |
| Стриминговая компиляция | ✅ Парсинг идёт параллельно с загрузкой | ⚠️ Ограниченная |
| Фоновые потоки для JIT | ✅ Несколько потоков | ⚠️ Более ограниченно |
| Результат для 1.8 MB JS | ~200–500 ms | ~3–6 s |

Safari на iOS (даже на A17 Pro) парсит большие монолитные JS-файлы значительно медленнее V8 на десктопе. WKWebView — Apple ограничивает ресурсы JIT в браузере относительно нативных приложений. Это известное и задокументированное ограничение, не баг.

### Корневая причина: монолитный `react-vendor` (1788 KB raw / 503 KB gzip)

В `vite.config.ts` всё складывалось в один чанк: React, ReactDOM, React Router, Radix UI (~20 пакетов), lucide-react, Supabase, motion, vaul. Браузер был обязан полностью скачать, распарсить и скомпилировать **1.8 MB** прежде чем React запустился. На Safari/мобайл — 3–6 с.

Оригинальный комментарий "avoid cross-chunk init order" был написан для старой Vite. С `resolve.dedupe` (уже стоит в конфиге) React существует в единственном экземпляре вне зависимости от числа чанков.

### Решение: разделение на 8 параллельных чанков

```
BEFORE: 1 файл × 1788 KB raw (503 KB gzip) — загрузка ПОСЛЕДОВАТЕЛЬНО

AFTER:  8 файлов, загружаются ПАРАЛЛЕЛЬНО через HTTP/2 + modulepreload
```

| Чанк | Raw | Gzip |
|---|---|---|
| `vendor-react` (react + react-dom + @tanstack/query+table) | ~236 KB | ~72 KB |
| `vendor-router` (react-router) | 120 KB | 40 KB |
| `vendor-radix` (@radix-ui + vaul + cmdk) | 236 KB | 60 KB |
| `vendor-icons` (lucide + phosphor) | 204 KB | 51 KB |
| `vendor-supabase` (@supabase/supabase-js) | 176 KB | 46 KB |
| `vendor-motion` (motion library) | 132 KB | 44 KB |
| `vendor-utils` (zustand, clsx и т.д.) | 132 KB | 44 KB |
| **Суммарно** | **~1232 KB** | **~357 KB** |

**Примечание (2026-02-28):** @tanstack вынесен в тот же чанк, что и React (`vendor-react`), чтобы избежать ошибки `M.createContext is undefined` в Tauri и на части мобильных окружений (порядок выполнения чанков). См. `docs/PERFORMANCE_AND_TAURI_ANALYSIS.md`.

**Ключевые числа:**
- Наибольший одиночный чанк: **~72 KB gzip** (vendor-react, с TanStack) — вместо 503 KB монолита
- Суммарный размер на 30% МЕНЬШЕ (357 KB vs 503 KB) — лучший tree-shaking при раздельных чанках
- React Router 7 автоматически генерирует `<link rel="modulepreload">` для всех vendor-чанков → браузер скачивает их одновременно

**Что НЕ выносится в vendor намеренно:**
- prosemirror, yjs, @blocknote, @tiptap, @platejs — остаются в lazy editor-чанках (риск "localsInner" при двойном экземпляре)
- AWS SDK — уже auto-split в upload-чанк, только при загрузке файлов
- recharts, @dnd-kit и прочие page-specific — Rollup auto-split по роутам, не попадают в initial load

### Safety net: защита от бесконечного прелоадера

В `index.html` и через `scripts/preloader-snippet.js` добавлен inline-скрипт: если React не скрыл прелоадер за 8 с (ошибка JS, полная потеря сети), прелоадер скрывается принудительно. Это стандартная практика production-приложений против infinite loading state — не временный костыль.

### Ошибка «text/html is not a valid JavaScript MIME type»

Эта ошибка возникает, когда браузер запрашивает файл `.js` (например `/assets/vendor-react-xxx.js`), а сервер отдаёт **HTML** (обычно `index.html`) вместо JavaScript. Браузер пытается выполнить ответ как JS → падает с MIME type error → скрипты не загружаются → React не стартует → прелоадер не исчезает.

**Причины:**
1. **SPA fallback на 404** — для любого 404 сервер отдаёт `index.html`. Запрос к `/assets/xxx.js` при отсутствии файла даёт 404 → отдаётся HTML.
2. **Неправильный корень деплоя** — если выкладывается `dist` вместо `dist/client`, то `index.html` лежит в `/client/index.html`, а ссылки в нём ведут на `/assets/xxx.js` → файлы ищутся не там → 404 → fallback в HTML.
3. **Устаревший index.html** — в кеше (браузер, CDN, Service Worker) остаётся старый `index.html` со старыми именами чанков (например `react-vendor-B-ni3yLN.js`). После нового деплоя таких файлов уже нет → 404 → fallback.

**Что сделано в проекте:**
- **server.js** (локальный `npm start`): для путей `/assets/*` SPA fallback отключён — при отсутствии файла возвращается 404, а не `index.html`.
- **Cloudflare Pages:** в настройках проекта обязательно указать **Build output directory = `dist/client`** (см. `docs/CLOUDFLARE_PAGES_DEPLOY_ANALYSIS.md`). Тогда файлы из `dist/client/assets/` доступны по `/assets/` и не дают 404.
- **Жёсткое обновление:** при появлении MIME-ошибки после деплоя пользователю стоит сделать hard refresh (Cmd+Shift+R / Ctrl+Shift+R) или очистить кеш сайта, чтобы подтянуть новый `index.html` и актуальные чанки.

### Следующие шаги (при необходимости)

- Lazy-load в `root.tsx`: `SearchCommandPalette`, `GamificationActivityTracker`, `HotkeysListener` (не нужны при first-paint)
- Разобраться с `useTranslation-*.js` (68 KB gzip — вероятно включает весь en-locale inline)
- `themeStore-*.js` (31 KB gzip — возможно лишние зависимости)
