# Глубокий анализ страницы профиля (ProfilePage)

**Дата:** 27.02.2026  
**Область:** `ProfilePage`, маршруты профиля, API, App Shell, UX/UI, доступность, производительность, best practices.  
**Ограничение:** Анализ без изменений кода; только исследование и рекомендации.

---

## 1. Контекст и границы

### 1.1 DOM и позиционирование

- **Контейнер:** `div#root` → flex column → `main` (overflow-y-auto) → контентная колонка → `#app-shell-scroll` → **`<main id="main">`** (ProfilePage).
- **Размеры из запроса:** top=56px (под TopBar), left=0, width=692px, height=1218px — контент в одной колонке внутри скролла App Shell.
- **Класс main:** `w-full min-w-0 space-y-4 sm:space-y-6 lg:space-y-6 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6` — отступы и вертикальные промежутки согласованы с дизайн-системой.

### 1.2 Маршрутизация

- **Realm-профиль:** `app/routes/$realm.profile.$id.tsx` — `/:realm/profile/:id` (например `/it/profile/:uuid`). Есть `clientLoader` с предзагрузкой профиля через `getUserProfile(id, realmId)` и meta (title, description, og:*, canonical).
- **Legacy редирект:** `_appshell.profile.$id.tsx` — `/profile/:id` → редирект на `/{realm}/profile/:id` (realm из `getLastRealmSlug()` или default).
- Профиль всегда рендерится внутри App Shell (левая панель + TopBar + скролл); отдельного SiteHeader нет.

---

## 2. Архитектура данных и API

### 2.1 Источники данных

- **Supabase:** таблицы `profiles` (глобальный профиль) и `realm_profiles` (профиль по realm). Миграция `040_realm_profiles.sql`: `user_id`, `realm_id`, `username`, `nickname`, `tag`, `bio`, `avatar`, `cover_image`, даты. RLS: чтение для всех, insert/update только свой.
- **getUserProfile(userId, realmId):** при наличии `realmId` сначала читается `realm_profiles`, при отсутствии строки — fallback на `profiles`. Статьи, комментарии, закладки фильтруются по `realm_id`. Дополнительно: `follows` (подписчики/подписки), счётчики, роли из `profiles`.
- **Типы:** `UserProfile` в `@/types/profile`: user (id, uuid, username, tag, bio, memberSince, avatarUrl, coverImageUrl, role), stats, highlights (tags), articles, comments, bookmarks.

### 2.2 Хранение аватара и обложки

- В коде используются: `normalizeR2Url()` для отображения (поддержка R2 Public URL), `stripBlobUrlForApi()` при сохранении (blob не персистится).
- Загрузка: в `ProfileSettings` используется `uploadImageToImgBB` для avatar/cover; в проекте также есть `uploadImage`/`uploadToR2` для папок `avatars` и `covers`. Итог: два пути — ImgBB (в настройках профиля) и R2 через общий upload — стоит унифицировать и явно выбрать один источник истины для продакшена (см. `.cursorrules`: R2/Supabase Storage через `VITE_STORAGE_PROVIDER`).

### 2.3 Состояние и кэш

- TanStack Query: `['profile', profileId, realmId]`, staleTime 2 min, gcTime 10 min, refetchOnWindowFocus. Follow status: отдельный запрос `checkFollowStatus(profileId, currentUser.uuid)` при просмотре чужого профиля.
- Zustand: `useProfileDetailsStore` (локация, сайт, соцсети — для своего профиля), `useGamificationStore` (уровень, XP, достижения, активность). Gamification подставляется в правую панель и зависит от `setStatsForAchievements` после загрузки профиля.

---

## 3. Структура UI и компоненты

### 3.1 Hero-блок (баннер + аватар + мета + действия)

- **Разметка:** CSS Grid, три строки: (1) баннер aspect 4/1, min-height 5rem/7rem, (2) зона перекрытия с аватаром и кнопками, (3) имя, handle, био, мета, подписчики.
- **Параллакс:** `useMotionValue(scrollY)` от `#app-shell-scroll`, `bannerY` и `bannerScale` через `useTransform`; учёт `prefers-reduced-motion` (отключение трансформаций).
- **Аватар:** 20/24/28 (mobile/sm/md), скругление `--radius-lg`, border 4px в цвет фона hero, отрицательный margin для перекрытия баннера (стиль в духе X/Twitter).
- **Действия:** Dropdown «Ещё» (поделиться, копировать ссылку, пожаловаться), опционально Dropdown соцсетей, кнопка «Настройки» (свой) или «Подписаться/Отписаться» (чужой). Кнопки с min 44px по высоте на md (touch targets).
- **Роли:** маппинг из `getRoleByUuid` и `ROLE_BY_UUID`, отображение Badge (Owner, Admin и т.д.).

### 3.2 Контент: табы и сайдбар

- **Табы:** PillsGroup (articles / comments / bookmarks) с иконками и счётчиками в Badge. AnimatePresence + motion для смены контента (слайд по горизонтали).
- **Статьи:** до 12 с анимацией появления, остальные без задержки; ArticleCard с переходом в `/{communityBase}/articles/:id`. Фильтрация по автору (только статьи владельца профиля).
- **Комментарии/закладки:** списки с карточками, empty state с иконкой и текстом из i18n.
- **Правая панель (App Shell):** задаётся через `setRightPanelContent`: LevelCard, AchievementsCard, ActivityFeedCard (свой профиль), ProfileStatsCard, блок «В других мирах» (ссылки на тот же профиль в других realm), подсказка про настройки по realm. Контент правой панели не дублирует старый «ProfileRightPanel» (тот помечен как legacy, не рендерится в текущем потоке).

### 3.3 Семантика и a11y

- **Плюсы:** `<main id="main">`, `aria-label` на секции профиля из `t('profile.pageTitle')`, кнопки с `aria-label` (доп. действия, соцсети, настройки), иконки с `aria-hidden` где декоративно, разделители с `aria-hidden`.
- **Потенциал улучшений (по W3C/ARIA и поиску best practices):**
  - Явный skip link к `#main` в корне (в root/AppShell), если ещё не реализован глобально.
  - Для смены табов: убедиться, что выбранная вкладка имеет `aria-selected="true"` и роль `tab`, контейнер — `role="tablist"` (PillsGroup стоит проверить на соответствие tab pattern).
  - Статус «ссылка скопирована»/тосты: по возможности выносить в `role="status"` с `aria-live="polite"`.
  - Заголовки: один логический `<h1>` на странице (сейчас имя пользователя в hero) — ок; ниже при необходимости использовать иерархию h2/h3 для секций «Статьи», «Комментарии», «Закладки».

---

## 4. UX и отраслевые практики

### 4.1 Сравнение с типовыми профилями (Twitter/GitHub/LinkedIn, форумы)

- **Визуальная идентичность:** аватар, обложка, имя, handle (@tag), био — соответствуют ожиданиям. Рекомендуемые размеры аватара (например 400×400 / 500×500 для ретина) и обложки в настройках загрузки стоит явно документировать или ограничивать на бэкенде/при кропе.
- **Ядро информации:** имя, username/tag, био, дата «Прибыл», подписчики, локация, сайт — присутствуют. Ограничение длины био на уровне API/валидации (как в PROFILE_PAGE_REBUILD.md и настройках) снижает риски переполнения.
- **Социальные связи:** подписка/отписка, ссылки на соцсети (в dropdown), «В других мирах» — хорошо для сообщества и мульти-realm.
- **Контент:** табы «Статьи / Комментарии / Закладки» с чёткими empty states и CTA «Создать статью» для своего профиля — логично для форума/медиа-платформы.

### 4.2 Рекомендации из поиска (профиль 2024–2025, a11y)

- **Профиль как «история»:** показ вклада (статьи, комментарии) и геймификация (уровень, достижения, активность) уже есть; при желании можно добавить явные блоки «Интересы»/топ тегов (данные в `highlights.tags` уже приходят).
- **Валидация и модерация:** уникальный tag, правила для username, репорт — реализованы; модерация через репорты не требует ручного пре-апрува профилей, что совпадает с практиками сообществ.
- **Навигация и организация:** чистая иерархия (hero → табы → контент), правая панель не перегружена — соответствует принципу «лёгкого сканирования».

---

## 5. Интеграция с App Shell и правой панелью

- **Context:** `useAppShell()` — `setPageTitle`, `setRightPanelContent`, `setRightPanelOpen`. Заголовок TopBar устанавливается по имени пользователя; при размонтировании профиля панель очищается (`setRightPanelContent(null)`, `setRightPanelOpen(false)`).
- **Зависимости эффекта правой панели:** profile, realmSlug, level, xpProgressPercent, xpIntoLevel, xpForLevel, streakDays, achievements, activityFeed, isOwnProfile, setRightPanelContent, setRightPanelOpen, t. Большой список — при рефакторинге можно вынести контент правой панели в отдельный компонент/хук с мемоизацией, чтобы не пересобирать JSX при каждом изменении уровня/XP (если появятся мерцания или лишние ререндеры).
- **Ширина контента:** основная колонка в `#app-shell-scroll` не ограничена max-width; ширина 692px из снимка — след текущего viewport/layout. По стратегии app shell ограничение по ширине только у текстовых блоков при необходимости; для профиля текущее поведение согласовано с документом.

---

## 6. Производительность и оптимизация

- **Изображения:** баннер и аватар с `loading="lazy"`, обработка ошибок (`onError` → setCoverError/setAvatarError, fallback на инициалы). Нет явного использования `srcset`/sizes для респонсивных размеров — при росте трафика можно добавить ресайз на бэкенде или Cloudflare Images (доки Cloudflare: трансформация перед сохранением в R2, AVIF и т.д.) и отдавать несколько размеров.
- **Списки:** отображается до 12 статей с анимацией, остальные без задержки — разумный компромисс; при очень длинных списках можно рассмотреть виртуализацию (например react-virtual) или пагинацию/«Показать ещё».
- **Запросы:** один основной запрос профиля (статьи, комментарии, закладки, подписчики параллельно в `getUserProfile`); отдельно — follow status. Предзагрузка в `clientLoader` realm-маршрута уменьшает задержку до первого контента.

---

## 7. i18n и контент

- Ключи профиля в `profile.*`: pageTitle, level, progress, xp, memberSince, followersLabel, statsLabel, articlesCount, likesCount, commentsCount, табы, empty states, действия (share, copy, report, subscribe, settings), другие миры, подсказка по realm. Дубли ключа `pageTitle` в одном объекте в en.json — лучше оставить один раз для избежания путаницы.
- Язык дат: `language === 'ru' ? 'ru-RU' : 'en-US'` в ActivityFeedCard и в комментариях; для «Прибыл» используется `formatDate` (MM.YYYY) и `t('profile.memberSince', { date })`.

---

## 8. Риски и технический долг (без костылей)

1. **Два пути загрузки аватара/обложки:** ImgBB в ProfileSettings vs R2/Supabase через `uploadImage` — определить один провайдер для продакшена и привести настройки профиля к нему; в .cursorrules уже зафиксирован выбор через `VITE_STORAGE_PROVIDER`.
2. **Множественные алиасы полей:** в ProfilePage и API используются `avatar`, `avatar_url`, `avatarUrl`, `photo_url` и аналоги для cover — нормализация в `getUserProfile` уже есть; на стороне страницы можно опираться только на `avatarUrl`/`coverImageUrl` из типа `UserProfile`, чтобы не множить проверки.
3. **Правовая панель:** тяжёлый эффект с большим списком зависимостей — кандидат на вынос в кастомный хук или мемоизированный компонент, подписанный только на нужные слайсы (например profile + isOwnProfile + gamification), чтобы стабилизировать ссылки и уменьшить частоту обновлений.
4. **Clans-блок:** в PROFILE_PAGE_REBUILD.md описан блок «Кланы» с навигацией в explore; в текущем ProfilePage этого блока нет — либо отложенная фича, либо документ требует обновления.

---

## 9. Соответствие правилам проекта (.cursorrules)

- **Стек:** React, Tailwind, cn(), motion, Zustand, TanStack Query — используются.
- **Роутинг:** file-based, layout без правки сгенерированного `app/routes.ts` — соблюдено.
- **i18n:** useTranslation(), ключи из locales — да.
- **Диалоги:** ReportDialog присутствует; при добавлении новых модалок — использовать DialogDescription/aria-describedby.
- **Хранилище:** R2/Supabase через env; нормализация URL через `normalizeR2Url` и учёт CORS для R2 — отражено в коде и правилах.
- **Тесты:** в `src/api/__tests__/profile.test.ts` есть тесты API; для тяжёлой UI-логики ProfilePage при последующих изменениях стоит добавлять тесты рядом с компонентом или в pages.

---

## 10. Использованные источники

- Код: `ProfilePage.tsx`, `profile.ts` (API), `types/profile.ts`, маршруты `$realm.profile.$id`, `_appshell.profile.$id`, компоненты LevelCard, ProfileStatsCard, ProfileSkeleton, AppShellContext, PROFILE_PAGE_REBUILD.md, strategy-app-shell-redesign.md, APPSHELL_CURRENT_OVERVIEW.md.
- Миграции: `040_realm_profiles.sql`.
- Локали: `en.json` / `ru.json` (секция profile).
- Поиск: UX best practices профилей 2024–2025, a11y (W3C, Bolt Design System, profile patterns), структура профилей (GitHub, Twitter-style).
- MCP: Context7 (resolve-library-id для React), Cloudflare Docs (R2, Images, оптимизация загрузки изображений).
- Правила: `.cursorrules` (архитектура, UI, тесты, хранилище).

---

## 11. Краткие выводы

- Страница профиля встроена в App Shell, использует realm-scoped API и правую панель с геймификацией и статистикой; структура (hero → табы → контент) и данные соответствуют современным практикам профилей сообществ.
- Сильные стороны: семантика main/aria, учёт reduced-motion, touch targets, предзагрузка и кэш, empty states и CTA, репорт и подписка.
- Улучшения без костылей: унификация загрузки аватара/обложки под один storage provider, стабилизация эффекта правой панели (мемоизация/хук), при необходимости — доработка a11y табов и статусов, опциональная оптимизация изображений (ресайз/AVIF) и виртуализация или пагинация длинных списков при росте данных.
