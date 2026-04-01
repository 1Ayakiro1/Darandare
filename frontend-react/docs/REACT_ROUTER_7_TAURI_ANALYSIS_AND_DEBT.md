# Глубокий анализ: React Router 7 + Tauri — технический долг и рекомендации

**Дата:** 2025-02  
**Цель:** Зафиксировать текущее состояние после миграции на RR7 и сосуществования с Tauri, перечень костылей/временных решений, исследование best practices и варианты упрощения.

> **Актуальность (2025-02):** Документ описывает состояние до рефакторинга. Текущее состояние: в `entry.client.tsx` используется `hydrateRoot(document, <HydratedRouter />)`, без подмены HTML в Vite, без `?tauri=1`, без флагов sessionStorage и плашек «Tauri dev». Оставшиеся пункты (generate-spa-index, OAuth redirect на localhost) по-прежнему релевантны.

---

## 1. Краткое резюме

- **Официальная модель RR7 SPA:** один `index.html` (build-time), гидрация через `hydrateRoot(document, <HydratedRouter />)` в `entry.client.tsx`. Никакого runtime SSR при `ssr: false`, но в **dev** плагин RR по-прежнему отдаёт документ через свой handler (фактически SSR-подобный поток).
- **Официальная модель Tauri:** статический хост; в production — `frontendDist` со статикой (без сервера); в dev — `devUrl` (например `http://localhost:5173`) и WebView грузит живой ответ Vite.
- **Наш случай:** Один entry (`entry.client.tsx`) обслуживает и браузер, и Tauri dev, и Tauri build. Мы **не** гидратируем документ по стандарту RR7, а монтируем только в `#root` через `createRoot` + `HydratedRouter`, плюс множество ветвлений по окружению (браузер / Tauri dev / Tauri build, OAuth callback на localhost:5173, `?tauri=1`, sessionStorage-флаги). В результате накопился существенный технический долг и хрупкое поведение (в т.ч. плашка «Tauri dev» после OAuth в сборке).

---

## 2. Как делают другие и что говорят доки

### 2.1. React Router 7

- **SPA mode:** `ssr: false` в `react-router.config.ts` → build-time генерация `index.html`, клиент должен его **гидратировать** (`hydrateRoot` + `HydratedRouter`). Официальный entry — см. `npx react-router reveal`.
- **Framework vs Library:** Framework mode с SPA всё равно рассчитан на HydratedRouter и единый документ от фреймворка. Library mode с `createBrowserRouter` + `RouterProvider` — свой HTML, свой entry, без SSR/гидрации.
- **Документация:** [Single Page App (SPA)](https://reactrouter.com/how-to/spa), [entry.client.tsx](https://reactrouter.com/api/framework-conventions/entry.client.tsx) — везде упор на `hydrateRoot(document, ...)` и `HydratedRouter`.

### 2.2. Tauri

- **Production:** WebView грузит статику из `frontendDist` (asset protocol / `https://asset.localhost`). Никакого Node, никакого SSR в рантайме.
- **Development:** `devUrl` + `beforeDevCommand` — WebView открывает Vite dev server; если плагин RR в dev отдаёт «SSR-подобный» документ, Tauri получает тот же ответ.
- **OAuth:** Рекомендации (в т.ч. [Tauri discussions](https://github.com/tauri-apps/tauri/discussions), [Stack Overflow](https://stackoverflow.com/questions/74597101/tauri-redirect-uri-schema)) — использовать **localhost HTTP callback** (например локальный сервер или `tauri-plugin-oauth`), а не кастомные схемы `tauri://`, т.к. многие провайдеры принимают только `http(s)`.

### 2.3. Вывод из исследований

- Чистый RR7 SPA: один сгенерированный индекс, один entry с `hydrateRoot(document, <HydratedRouter />)`, без кастомной подмены HTML в dev.
- Чистый Tauri + SPA: production = статика из dist; dev = либо тот же статический билд (например `vite preview`), либо живой Vite с пониманием, что документ может быть «как у браузера».
- Комбинация RR7 Framework + Tauri dev на одном dev-сервере создаёт конфликт: RR в dev отдаёт документ под гидрацию, а мы хотим «чистый SPA» с `createRoot` только в `#root` и разным поведением для Tauri/браузера — отсюда необходимость подмены HTML и ветвлений в entry.

---

## 3. Инвентаризация текущих решений и технического долга

### 3.1. `app/entry.client.tsx`

| Элемент | Назначение | Оценка |
|--------|------------|--------|
| `clearServerInjectedAssets()` / `clearRoot()` | Очистка head/root перед монтированием в «не-нормальном» режиме (Tauri dev, браузер с `?tauri=1`). | Костыль: дублирует логику плагина, усложняет рассуждение о первом кадре. |
| `isTauriEnv`, `hasTauriParam`, `isTauriDev`, `isTauriBuildRevisit`, `isNormalBrowser`, `shouldRunApp` | Разделение сценариев: браузер без tauri, браузер с tauri=1, Tauri dev (localhost:5173), Tauri build, возврат в build после OAuth на 5173. | Высокий долг: много состояний, хрупкая эвристика (hostname + port + sessionStorage). |
| `sessionStorage.darandare_tauri_build` | Запоминание «мы уже заходили из Tauri build», чтобы при переходе на localhost:5173 (OAuth callback) не показывать плашку «Tauri dev». | Костыль: зависит от порядка навигации и того, что первый заход в сборке не на 5173. |
| Редирект при `!isTauriEnv && hasTauriParam` | Убрать `?tauri=1` из URL в браузере, чтобы сервер отдал «нормальный» документ. | Разумный workaround, но часть общей «войны» с URL и кэшем. |
| `hydrateApp()` | createRoot + HydratedRouter, ранний `import('@/lib/supabase')` для detectSessionInUrl. | Отход от доки: не hydrateRoot(document), а createRoot(root). Ранний импорт Supabase — workaround под OAuth. |
| `mount()` | Показ плашки «Tauri dev» или «Откройте без ?tauri=1» при отсутствии __reactRouterContext или в «подсказочном» режиме. | Временное решение: вместо единого пути — второй путь с UI-подсказкой. |
| Два пути монтирования (hydrateApp vs mount) | Один entry обслуживает и приложение, и подсказки в зависимости от флагов. | Архитектурный долг: один файл решает и роутинг, и «режим окружения». |

### 3.2. Vite: плагин `vitePluginInjectSpaClearScript`

| Элемент | Назначение | Оценка |
|--------|------------|--------|
| Срабатывание только при `url.includes('tauri=1')` | Подмена HTML только для Tauri devUrl, чтобы браузер не получал «Tauri-версию» документа. | Необходимое условие, но привязка к одному query-параметру — хрупкость. |
| Вставка `SPA_CLEAR_SCRIPT` + замена скрипта на `entry.client.tsx` | В Tauri dev отдавать документ с очисткой root/head и нашим entry, чтобы избежать гидрации и использовать createRoot. | Сильный костыль: модификация ответа сервера под один сценарий. |
| Удаление link/script тегов в подменённом HTML | Уменьшение предзагрузки и предупреждений для «Tauri-entry». | Часть того же костыля. |
| Cache-Control: no-store для модифицированного ответа | Снижение риска отдачи закэшированного «Tauri-документа» в браузере. | Разумно, но в связке с остальным. |

### 3.3. Vite: плагин `vitePluginSSRErrorDoc`

| Элемент | Назначение | Оценка |
|--------|------------|--------|
| Подмена тела ответа при 500 на HTML с DOCTYPE | Избежание Quirks Mode в Firefox. | Принятая практика, не долг. |
| Редирект /favicon.ico → /favicon-32x32.png | Избежание 500 на favicon. | Стандартный обход. |

### 3.4. `app/root.tsx`

| Элемент | Назначение | Оценка |
|--------|------------|--------|
| `isSpaLayout = typeof document !== 'undefined'` | На клиенте — фрагмент + порталы (Links/Scripts); на сервере — полный документ (html/head/body). | Осознанное различие сервер/клиент для обхода несовпадения разметки; увеличивает сложность Layout. |
| Inline script отключения SW на localhost:5173 | В dev снять регистрацию Service Worker, чтобы документ не брался из кэша SW. | Локальный workaround под кэш. |
| `suppressHydrationWarning` на html/head/body и обёртке Scripts | Смягчение предупреждений гидрации при намеренных отличиях. | Допустимо, но маскирует расхождения. |
| Отказ от `<Meta />` в Layout | Избежание hydration mismatch по meta. | Задокументированное решение; meta задаются клиентом/index. |

### 3.5. Auth и OAuth

| Элемент | Назначение | Оценка |
|--------|------------|--------|
| `getOAuthRedirectOrigin()` в `src/lib/tauri.ts` | В Tauri использовать `VITE_FRONTEND_URL` (например http://localhost:5173), чтобы Supabase редиректил на наш callback, а не на supabase.co. | Необходимо из-за ограничений провайдеров (только http(s)), но заставляет после OAuth открывать localhost:5173 в WebView сборки → срабатывает логика «Tauri + 5173» и плашка. |
| `authStore.initialize()` всегда вызывает `getCurrentUser()` | Восстановление сессии из Supabase (localStorage) даже без cookie. | Исправление прошлой логики «только cookie»; уменьшает долг. |
| sessionStorage `darandare_tauri_build` в entry.client | Обход показа плашки после OAuth, когда редирект ведёт на 5173. | Прямое следствие выбора redirect URL; хрупко (зависит от первого захода не с 5173). |

### 3.6. Сборка и скрипты

| Элемент | Назначение | Оценка |
|--------|------------|--------|
| `scripts/generate-spa-index.js` | Пост-обработка dist: прелоадер, base для Tauri, правка путей в manifest, дублирование чанков с заменой I/l в хеше. | Много эвристик (I/l 404 loop), привязка к выходу RR build. |
| `swapIlInHash` | Обход 404 из-за различия I/l в запросе и манифесте в Tauri. | Явный технический долг. |
| `fixManifestAssetPaths()` | Замена `./assets/` на `/assets/` в manifest для preview/Tauri. | Workaround под base и окружением. |

### 3.7. Конфигурация

| Элемент | Назначение | Оценка |
|--------|------------|--------|
| `tauri.conf.json` devUrl с `?tauri=1` | Чтобы Vite-плагин подменял HTML только для Tauri dev. | Единственная точка согласования с плагином; магическая строка. |
| `react-router.config.ts` ssr: false | Официальный SPA mode. | Соответствует доке. |
| `vite.config.ts` base: forTauri ? './' : '/' | Корректные пути в Tauri (статика из папки). | Стандартно для Tauri. |

---

## 4. Корневые причины накопления долга

1. **Несовпадение модели RR7 SPA и желаемого поведения**  
   RR7 SPA предполагает один документ и гидрацию. Мы хотим: (a) в браузере — один документ без гидрации документа (только createRoot в #root), (b) в Tauri dev — другой документ (подмена плагином), (c) в Tauri build — статику без подмены. Один entry пытается обслужить все три случая и ещё OAuth callback на 5173.

2. **OAuth redirect на localhost:5173 в Tauri build**  
   Чтобы Supabase принял redirect, мы используем `VITE_FRONTEND_URL` (часто http://localhost:5173). После логина WebView переходит на 5173 → та же логика, что и «Tauri dev» (host + port) → без флага sessionStorage показывалась бы плашка. Отсюда необходимость запоминать «мы из сборки».

3. **Dev-сервер RR отдаёт документ «под гидрацию»**  
   При `ssr: false` в dev плагин всё равно обрабатывает документ-запросы и отдаёт HTML с контекстом. Мы не гидратируем документ, а монтируем в #root — сознательное отклонение от доки, которое тянет за собой очистку, два пути в entry и риск расхождений.

4. **Один HTML-поток для браузера и Tauri dev**  
   Плагин различает только по `?tauri=1`. Браузер без параметра и Tauri с параметром получают разный HTML от одного сервера — логика разъезжается в entry и в плагине.

---

## 5. Best practices (как делают другие)

- **RR7 SPA:** Один entry с `hydrateRoot(document, <StrictMode><HydratedRouter /></StrictMode>)`, Layout и разметка под гидрацию, без кастомной подмены документа в dev.
- **Tauri + SPA:** Production — только статика из `frontendDist`. Dev — либо та же статика через `vite preview` / `serve`, либо отдельный «браузерный» сценарий без Tauri-специфики в том же dev-сервере.
- **OAuth в Tauri:** Использовать локальный HTTP callback (localhost с фиксированным портом или плагин вроде tauri-plugin-oauth), а не редирект в WebView на тот же dev-сервер, чтобы не смешивать «режим приложения» и «режим callback».
- **Разделение режимов:** Либо два конфига/два entry (например «web» и «tauri»), либо один билд и один entry без ветвлений по host/port/sessionStorage.

---

## 6. Рекомендации

### 6.1. Краткосрочно (снижение хрупкости без смены архитектуры)

- **OAuth в Tauri build:** Рассмотреть redirect URL не на localhost:5173, а на выделенный callback (например отдельный порт или tauri-plugin-oauth), чтобы после логина WebView не попадал на «страницу 5173» и не требовался sessionStorage-флаг.
- **Документировать флаги:** Явно описать в коде или в docs смысл `darandare_tauri_build`, `isTauriDev`, `shouldRunApp` и сценарии (первый заход, OAuth, dev vs build).
- **Единый источник «режима»:** Вынести определение окружения (browser / tauri-dev / tauri-build) в один модуль и использовать его и в entry, и при необходимости в плагине, чтобы не дублировать эвристики.

### 6.2. Среднесрочно (упрощение entry и плагина)

- **Отдельный entry или конфиг для Tauri:** Например, при сборке для Tauri использовать другой entry (только createRoot + HydratedRouter, без ветвлений по Tauri dev), а в dev для Tauri не полагаться на подмену HTML, а открывать статический билд (preview) или смириться с ограничением «в Tauri dev только подсказка».
- **Уход от подмены HTML в dev:** Вариант — не подменять документ при `?tauri=1`, а в Tauri dev открывать `vite preview` (статика) или отдельный порт с «чистым» SPA без RR document handler.
- **Сокращение ветвлений в entry.client:** Минимум: один путь «запуск приложения» (createRoot + HydratedRouter), второй — только фатальная ошибка при отсутствии __reactRouterContext. Плашки «Tauri dev» / «без ?tauri=1» выносить в отдельную страницу или убрать при переходе на статику для Tauri dev.

### 6.3. Долгосрочно (приведение к стандартной модели)

- **Вариант A — полное следование RR7 SPA:** Один сгенерированный index, один entry с `hydrateRoot(document, <HydratedRouter />)`, Layout без раздвоения сервер/клиент по документу. Отказ от кастомного index с прелоадером в том виде, где он ломает гидрацию, или перенос прелоадера внутрь React-дерева.
- **Вариант B — RR7 Library mode:** Выход из Framework mode: `createBrowserRouter` + `RouterProvider`, свой index.html и один entry с `createRoot` без HydratedRouter. Полный контроль над документом и монтированием; отказ от file-based роутов и части возможностей Framework mode.
- **Вариант C — раздельные приложения/билды:** Отдельный «web» билд (RR7 SPA как в доке) и «tauri» билд (минимальный entry, статика, без RR document handler в dev), с общим кодом роутов/компонентов, но разными точками входа и конфигами.

---

## 7. Сводная таблица технического долга

| Категория | Что | Где | Степень |
|-----------|-----|-----|--------|
| Entry | Множество флагов (isTauriDev, shouldRunApp, sessionStorage) | entry.client.tsx | Высокая |
| Entry | Два пути монтирования (hydrateApp / mount + плашки) | entry.client.tsx | Высокая |
| Entry | createRoot вместо hydrateRoot(document) | entry.client.tsx | Средняя (осознанное отклонение) |
| Entry | Ранний import Supabase для OAuth | entry.client.tsx | Низкая (workaround) |
| Vite | Подмена HTML при ?tauri=1 (скрипт + замена тегов) | vite.config.ts | Высокая |
| Root | Раздвоение Layout (isSpaLayout), suppressHydrationWarning | root.tsx | Средняя |
| Root | Inline script отключения SW на 5173 | root.tsx | Низкая |
| Auth | Redirect на localhost:5173 в Tauri → необходимость флага «tauri build» | tauri.ts, entry.client | Средняя |
| Build | swapIlInHash, fixManifestAssetPaths, generate-spa-index | scripts/generate-spa-index.js | Средняя |
| Config | devUrl с ?tauri=1 как контракт с плагином | tauri.conf.json, vite.config.ts | Низкая |

---

*Документ можно использовать для приоритизации рефакторинга и обсуждения архитектуры с командой.*
