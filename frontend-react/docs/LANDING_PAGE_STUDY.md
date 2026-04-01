# Изучение лендинг-страницы Darandare (ForumLandingPage)

**Дата:** 2025-02-28  
**Цель:** Досконально изучить лендинг: код, best practices, документация, MCP (Cloudflare, Context7), без костылей и техдолга.

---

## 1. Текущая архитектура

### 1.1 Роутинг и layout

- **Маршрут:** `app/routes/_index.tsx` → path `/`
- **Компонент:** `ForumLandingPage` (lazy-loaded), обёрнут в `Suspense` с `IndexFallback`
- **Layout:** Корневой `Root` из `app/root.tsx`. Лендинг **не** входит в `_appshell` — нет AppShellLayout, нет сайдбара, нет TopBar
- **Условие «лендинг»:** `location.pathname === '/' || location.pathname === ''` используется в:
  - `root.tsx` — выбор класса контейнера (`flex min-h-0` без `h-screen-dynamic`), `ConditionalFooter` (SiteFooter вместо BottomBar)
  - `SiteHeader.tsx` — на лендинге хедер не рендерится (маршрут `/` не под _appshell, поэтому хедера на `/` вообще нет)
  - `BottomBar.tsx` — скрытие на лендинге

Итог: на `/` отображаются только контент `ForumLandingPage` и `SiteFooter`. Хедера сверху нет (осознанное решение — «Hero Section - Asymmetric (no header on landing)»).

### 1.2 Структура ForumLandingPage

| Секция | Описание |
|--------|----------|
| Hero | H1 (SplittingText), описание, два CTA: «Start free» (→ community/realm-picker), «Pricing» (→ /pricing). Справа (lg) — демо-карточка статьи с логотипом, тегами, метриками |
| Marquee | Бегущая строка тегов по всем реалмам (IT, Science, Life): `MARQUEE_TAG_KEYS` + `forumLanding.marqueeTags`; на мобиле 14 тегов; `prefers-reduced-motion` отключает анимацию |
| Realms | Три карточки (IT, Science, Life) с иконками, описанием и ссылкой на `/:slug/community`; grid 1 col mobile, 2 sm, 3 lg |
| Customization | Заголовок «Make it yours» / «Под себя», описание: десятки тем, светлая/тёмная, свои акценты; иконка Palette |
| Formats | Три карточки: Статьи, Блоги, Форумы — заголовок и описание; grid как в Realms |
| Features | Видео (YouTube) по клику Play; справа — заголовок, подзаголовок, цикл из 4 фич с иконками |
| Final CTA | Заголовок с подчёркиванием, описание, кнопка «Register free» (авторизован → community, иначе → /auth?redirect=…) |

### 1.3 Мета и SEO (_index.tsx)

- `meta`: `title`, `description`, `og:title`, `og:description`, `og:type`
- **Нет:** `og:image`, `og:url`, `twitter:card`, `twitter:image`, JSON-LD (Organization/WebSite)

### 1.4 Производительность (уже учтённые моменты)

- Lazy load страницы: `lazy(() => import('@/pages/ForumLandingPage'))`
- Видео: iframe YouTube загружается только после клика Play (`videoPlaying === true`) — нулевые запросы до взаимодействия
- Marquee: на мобиле 12 тегов вместо 40 для снижения DOM/анимации
- Декоративные блюры: `blur-2xl`, скрытие на мобиле где указано (`hidden lg:block`)
- `SplittingText`: учёт `prefers-reduced-motion` (fallback без анимации), `delayUntilInView={false}` в hero для немедленного запуска
- CSS: `@media (prefers-reduced-motion: reduce)` для marquee и hero-title — анимации отключаются

### 1.5 Доступность (a11y)

- **Семантика:** один `h1` в hero, `h2` в Features и Final CTA, секции через `<section>`
- **Кнопки/ссылки:** `aria-label` на CTA и Play/Retry
- **Декорации:** `aria-hidden="true"` на блюрах и декоративном img
- **SkipLink:** в root есть `SkipLink` с `href="#main"`, но у корневого `<main>` в `root.tsx` **нет** `id="main"` — цель для «Skip to main content» отсутствует на всей SPA, включая лендинг
- **Язык:** `html lang="en"` в Layout (i18n RU/EN по контенту, не по атрибуту)

### 1.6 Контент и навигация

- **CTA:** основной переход — «Start free» → `communityTarget`: последний realm → `/${slug}/community`, иначе `/realm-picker`
- **Footer:** SiteFooter только на лендинге; ссылки на `/community`, `/pricing`, ресурсы, legal, соцсети
- **Локализация:** все строки из `forumLanding.*` в `en.json` / `ru.json`

---

## 2. Best practices (по исследованию)

### 2.1 Конверсия и контент (DebugBear, 2024–2025)

- **Один главный CTA** — повторять по странице. У вас: один основной («Start free» / «Register free») и вторичный «Pricing» — допустимо.
- **Заголовок и ценность** — чётко над сгибом; заголовок «Darandare» короткий, описание задаёт тон.
- **Минимум отвлечений** — на лендинге нет навбара (только футер), что хорошо для фокуса на CTA.
- **Социальное доказательство** — в текущем варианте нет отзывов/логотипов/цифр; при желании усилить конверсию можно добавить блок (тесты, цифры, цитаты).

### 2.2 SEO (2024–2025)

- **Core Web Vitals:** LCP &lt; 2.5s, INP &lt; 200ms, CLS &lt; 0.1 — важно для ранжирования.
- **Мета:** title и description есть; **рекомендуется добавить** `og:image` (и при необходимости `twitter:card` / `twitter:image`) для шаринга в соцсетях.
- **Схема (JSON-LD):** для лендинга полезны `WebSite` и при желании `Organization` — улучшают сниппеты и понимание сайта поисковиками.
- **Заголовки:** иерархия H1 → H2 соблюдена.

### 2.3 Производительность (Cloudflare, индустрия)

- **Cloudflare Pages:** статика и ассеты на edge; в доке упоминаются Core Web Vitals в Web Analytics, кэш, оптимизация скорости.
- **Above-the-fold:** быстрая отрисовка первого экрана — у вас нет тяжёлых скриптов/виджетов до взаимодействия; видео по клику — правильный подход.
- **Ресурсы:** прелоад критичных ресурсов (шрифты, ключевые изображения) при необходимости можно добавить через `critical-head-content` или meta/link в `_index`.

### 2.4 Доступность (SPA / React)

- **Фокус при смене маршрута:** при переходе на `/` фокус не переносится на заголовок страницы — для скринридеров желательно при монтировании лендинга вызывать `h1Ref.current?.focus({ preventScroll: true })` с `tabIndex={-1}` на H1 (или контейнере).
- **Landmarks:** `<main>` в root есть; у него должен быть `id="main"` для SkipLink.
- **Семантика:** использование `<section>`, одного H1, H2 — хорошая база; при росте секций можно добавить `aria-labelledby` к секциям с видимыми заголовками.

### 2.5 Копирайт и тон (hero, CTA, SEO)

- **NN/G:** текст в вебе должен быть кратким, сканируемым и объективным; пользователи не любят «marketese» и раздутые формулировки ([Concise, Scannable, and Objective](https://www.nngroup.com/articles/concise-scannable-and-objective-how-to-write-for-the-web/)).
- **Hero/SaaS:** заголовок — конкретный результат для пользователя; подзаголовок — кто аудитория и что получают; CTA — формулировка с уменьшением трения (без «Seriously», без пошагового тона).
- **Практика (2026):** в лендинге обновлены ключи: `forumLanding.hero.description` (ценность: статьи, обсуждения, геймификация, три реалма), `forumLanding.features.subtitle` (краткий слоган без «засунули сюда всё»), `forumLanding.finalCta.description` (OAuth-вход без email — фактом), `forumLanding.seo.description` (фактическое описание для сниппетов). Убраны повторяющиеся «Серьёзно» в privacy.title и features.editor.description.
- **Единый тон:** нейтрально-профессиональный, без сленга и самоиронии в hero/CTA; выгоды (OAuth, без email) — формулировать как факт, не как шутку.

---

## 3. Рекомендации (без костылей и техдолга)

### 3.1 Критичные (a11y и базовая SEO) — выполнено

1. **Добавить `id="main"` на корневой `<main>`** в `app/root.tsx` — сделано.
2. **Добавить `og:image`, `og:url`, Twitter Card, canonical** в `meta` для `_index.tsx` — сделано. Используется `VITE_FRONTEND_URL` для абсолютного URL; изображение по умолчанию `SEO_OG_IMAGE_PATH = '/icon-512x512.png'`. Для продакшена рекомендуется добавить `public/og-image.png` 1200×630 и поменять константу в `_index.tsx`.
3. **Фокус на H1 при монтировании лендинга** — сделано в `ForumLandingPage` (ref + `useEffect` + `tabIndex={-1}`).

### 3.2 Желательные (SEO и конверсия) — выполнено / по желанию

4. **JSON-LD WebSite** для лендинга — сделано: компонент `LandingJsonLd` в `_index.tsx` рендерит `<script type="application/ld+json">` с типом `WebSite` (name, url, description).
5. **Социальное доказательство:** при наличии — блок с цифрами или отзывами; без хардкода.
6. **Язык страницы:** при отдельных лендингах по локалям учесть `lang` в root (сейчас везде `en`).

### 3.3 Не менять (уже хорошо)

- Отдельный layout для `/` без app shell — осознанное решение, не ломать.
- Один главный CTA с повторением внизу страницы.
- Lazy load страницы и отложенная загрузка YouTube.
- Учёт `prefers-reduced-motion` в SplittingText и CSS.
- Использование семантических секций и заголовков.

---

## 4. Источники

- **Код:** `app/routes/_index.tsx`, `src/pages/ForumLandingPage.tsx`, `app/root.tsx`, `src/components/SiteFooter.tsx`, `src/components/SiteHeader.tsx`, `src/components/SplittingText.tsx`, `src/index.css` (marquee, hero, float).
- **Документация и практики:** DebugBear (landing page performance), веб-поиск (SEO, Core Web Vitals, React SPA accessibility), Cloudflare Docs (performance, Web Analytics, Core Web Vitals).
- **Context7:** React (semantic headings, focus management).
- **Правила проекта:** `.cursorrules` (архитектура, a11y, DialogDescription, темы, без костылей).

---

## 5. Чек-лист перед любыми доработками

- [ ] Не дублировать логику «isLanding» в новых местах — по возможности централизовать (например хук или константа маршрута).
- [ ] Все новые строки лендинга — в `forumLanding.*` в `en.json` и `ru.json`.
- [ ] Новые мета/OG — в `meta` в `_index.tsx` (или через Helmet только для этой страницы, без конфликта с root).
- [ ] Анимации — с `prefers-reduced-motion: reduce` и без лишней нагрузки на мобиле.
- [ ] Кнопки/ссылки — явные `aria-label` где текст неочевиден или иконка без текста.
- [ ] **OG image:** для лучшего отображения в соцсетях добавить `public/og-image.png` 1200×630 px и в `_index.tsx` задать `SEO_OG_IMAGE_PATH = '/og-image.png'`, `SEO_OG_IMAGE_WIDTH = 1200`, `SEO_OG_IMAGE_HEIGHT = 630`.
