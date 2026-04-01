# Destructive & Theme FOUC — Global Fix Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Устранить баги кэша прелоадера, FOUC primary/destructive, неконсистентность UI (DropdownMenuItem, хардкод красных) и зафиксировать контракт генерации деструктивного цвета.

**Architecture:** (1) Кэш: при сохранении настроек внешнего вида вычислять и записывать в localStorage `--primary`, `--destructive`, `--destructive-foreground` для инлайн-скрипта; скрипт при загрузке выставляет эти переменные и при отсутствии кэша подставляет дефолты для dark/light. (2) UI: добавить вариант `destructive` в DropdownMenuItem и заменить все ручные классы; заменить жёсткие red-* на токены темы (destructive / callout). (3) Контракт: явно задокументировать или поддержать частичный override в `generateDestructiveColor`.

**Tech Stack:** React, Zustand (themeStore), themeStoreUtils, accentPresets, Tailwind, critical-head-content (inline script), shadcn-style components.

**Связанный аудит:** недостатки и баги перечислены в ответе ассистента по запросу «Выяви все недостатки, баги, тупые решения» (деструктивный цвет и тема).

---

## Phase 1: Preloader cache и THEME_SCRIPT (FOUC)

### Task 1.1: Функция вычисления primary/destructive из preferences

**Файлы:**
- Modify: `frontend-react/src/theme/themeStoreUtils.ts`

**Шаги:**

1. В `themeStoreUtils.ts` после `resolveAccentValues` (или рядом с местом, где вызывается `generateDestructiveColor`) добавить экспортируемую функцию. Перед вызовом `resolveAccentValues` проверять акцент через `validateAccent(preferences.accent)`; если невалиден — возвращать `null`.

```ts
/**
 * Compute --primary, --destructive, --destructive-foreground for the given preferences.
 * Used to cache these values for the critical head script (avoids FOUC on next load).
 * Returns null if accent cannot be resolved (e.g. invalid key).
 */
export function getPreloaderAccentVars(preferences: StoredPreferences): {
  primary: string
  destructive: string
  destructiveForeground: string
} | null {
  if (!validateAccent(preferences.accent)) return null
  const resolved: ResolvedTheme =
    preferences.theme === 'dark' || preferences.theme === 'light'
      ? preferences.theme
      : resolveTheme(preferences.theme)
  const accentValues = resolveAccentValues(
    preferences.accent,
    preferences.customAccent,
    resolved
  )
  if (!accentValues) return null
  const destructiveColors = generateDestructiveColor(accentValues, resolved)
  return {
    primary: accentValues.primary,
    destructive: destructiveColors.destructive,
    destructiveForeground: destructiveColors.destructiveForeground,
  }
}
```

2. Убедиться, что импорт `generateDestructiveColor` и типы `StoredPreferences`, `ResolvedTheme` на месте; `resolveTheme` и `validateAccent` уже есть в файле.

3. Запустить тесты стора темы (если есть):  
   `npm run test -- --testPathPattern=themeStoreUtils|themeStore --run`  
   Ожидание: проходят.

4. Коммит: `fix(theme): add getPreloaderAccentVars for preloader cache`

---

### Task 1.2: Запись кэша primary/destructive в savePreferencesImmediate

**Файлы:**
- Modify: `frontend-react/src/theme/themeStoreUtils.ts` (блок `savePreferencesImmediate`)

**Шаги:**

1. В `savePreferencesImmediate` после записи `darandare:preloader-bg` и `darandare:preloader-color` добавить:
   - вызов `getPreloaderAccentVars(preferences)`;
   - если результат не `null`, записать:
     - `window.localStorage.setItem('darandare:preloader-primary', vals.primary)`;
     - `window.localStorage.setItem('darandare:preloader-destructive', vals.destructive)`;
     - `window.localStorage.setItem('darandare:preloader-destructive-foreground', vals.destructiveForeground)`.

2. Запустить тесты:  
   `npm run test -- --testPathPattern=themeStoreUtils|themeStore --run`  
   Ожидание: проходят.

3. Коммит: `fix(theme): cache primary and destructive in preloader localStorage`

---

### Task 1.3: Дефолтные значения primary/destructive для dark и light

**Файлы:**
- Modify: `frontend-react/app/critical-head-content.ts`

**Цель:** Иметь константы HSL для «pure» (дефолтный акцент) в light и dark, чтобы при первом заходе (без кэша) скрипт сразу выставлял правильные `--primary` и `--destructive`.

**Шаги:**

1. В `ACCENT_COLORS` (или в документации) взять значения для акцента `pure` для light и dark (primary, destructive, destructiveForeground). Либо захардкодить в комментарии в `critical-head-content.ts` две константы (например, для dark: primary из pure dark, destructive из generateDestructiveColor(pure dark)).
2. Добавить в скрипт (после `var resolved = theme;`) константы дефолтов для акцента «pure» (дефолт продукта). Значения из `accentPresets.ts` pure + generateDestructiveColor для pure:
   - `var DEFAULT_PRIMARY_LIGHT = '0 0% 0%'; var DEFAULT_PRIMARY_DARK = '0 0% 100%';`
   - `var DEFAULT_DESTRUCTIVE_LIGHT = '0 72% 48%'; var DEFAULT_DESTRUCTIVE_DARK = '0 72% 42%';`
   - `var DEFAULT_DESTRUCTIVE_FG = '210 40% 98%';`
   (pure не задаёт destructive в пресете — вычисляется: hue 0, sat 72, lightness light 48 / dark 42.)
3. Пока не применять их в скрипте — только завести константы и комментарий «used in Task 1.4».

4. Коммит: `chore(theme): add default primary/destructive constants for script`

---

### Task 1.4: Применение кэша и дефолтов в THEME_SCRIPT

**Файлы:**
- Modify: `frontend-react/app/critical-head-content.ts`

**Шаги:**

1. После блока с `preloaderPrimary` (сейчас скрипт только читает `darandare:preloader-primary` и при наличии ставит `--primary`):
   - читать также `darandare:preloader-destructive` и `darandare:preloader-destructive-foreground`;
   - если есть `preloaderPrimary` — `r.style.setProperty('--primary', preloaderPrimary)` (как сейчас);
   - если есть кэшированные destructive — выставить `--destructive` и `--destructive-foreground`;
   - если кэша нет (первый заход): выставить `--primary` и `--destructive` / `--destructive-foreground` из дефолтных констант для `resolved` (dark/light), введённых в Task 1.3.

2. Проверить вручную: очистить localStorage по ключу `darandare:appearance` и `darandare:preloader-*`, перезагрузить страницу с темой dark — до гидрации фон и primary/destructive должны соответствовать dark; после смены темы и сохранения при следующей загрузке кэш должен подхватываться.

3. Коммит: `fix(theme): apply primary and destructive in THEME_SCRIPT from cache or defaults`

---

## Phase 2: DropdownMenuItem variant="destructive"

### Task 2.1: Вариант destructive в DropdownMenuItem

**Файлы:**
- Modify: `frontend-react/src/components/ui/dropdown-menu.tsx`

**Шаги:**

1. Добавить в пропсы `DropdownMenuItem` опциональный `variant?: 'default' | 'destructive'`.
2. В `className` при `variant === 'destructive'` добавлять:  
   `text-destructive focus:text-destructive focus:bg-destructive/10`  
   (остальные классы без изменений).

3. Запустить линт и тесты UI:  
   `npm run test -- --testPathPattern=dropdown-menu --run`  
   (если такого теста нет — проверить вручную в Storybook или на странице с дропдауном.)

4. Коммит: `feat(ui): add destructive variant to DropdownMenuItem`

---

### Task 2.2: Замена ручных классов на variant="destructive"

**Файлы:**
- Modify: `frontend-react/src/components/article-page/comments/CommentCard.tsx`
- Modify: `frontend-react/src/components/community/PostCard.tsx`
- Modify: `frontend-react/src/pages/ReadingListPage.tsx`
- Modify: `frontend-react/src/components/community/BlogManageSheet.tsx`
- Любые другие файлы, где для пункта «Удалить»/«Report» используется `className="... text-destructive focus:bg-destructive/10"`.

**Шаги:**

1. Найти все вхождения `DropdownMenuItem` с `className` содержащим `text-destructive` и/или `focus:bg-destructive` (grep по кодовой базе).
2. Заменить на `variant="destructive"` и убрать из `className` эти токены (оставить только инсет/прочее, если есть).
3. Прогнать тесты и линт.
4. Коммит: `refactor(ui): use DropdownMenuItem variant=destructive where applicable`

---

## Phase 3: Замена хардкода red на токены темы

### Task 3.1: Профиль и роли — bg-destructive

**Файлы:**
- Modify: `frontend-react/src/components/settings/ProfilePreviewCard.tsx`
- Modify: `frontend-react/src/pages/ProfilePage.tsx` (роль owner: bg)
- Modify: `frontend-react/src/pages/settings/ProfileSettings.tsx` (палитра ролей)
- Modify: `frontend-react/src/components/settings/EditProfileModal.tsx`

**Шаги:**

1. В каждом файле заменить `bg-red-500` на `bg-destructive` (и при необходимости цвет текста на `text-destructive-foreground` для бейджей/чипов).
2. Убедиться, что семантика «роль owner = опасная/выделенная» сохраняется; при необходимости оставить комментарий.
3. Линт и визуальная проверка страниц профиля и настроек.
4. Коммит: `refactor(theme): use destructive token for profile role colors`

---

### Task 3.2: Админка — текст ошибок

**Файлы:**
- Modify: `frontend-react/src/pages/admin/AdminDashboardPage.tsx`

**Шаги:**

1. Заменить `text-red-600 dark:text-red-400` на `text-destructive`.
2. Коммит: `refactor(theme): use destructive for admin dashboard error text`

---

### Task 3.3: Callout error в prose

**Файлы:**
- Modify: `frontend-react/src/index.css` (блок `.prose-callout-error`)

**Шаги:**

1. Заменить текущие классы:
   - `bg-red-50 dark:bg-red-950/20 border-red-500 text-red-900 dark:text-red-100`
   на токены темы, например:
   - `bg-destructive/10 border-destructive text-destructive` (и при необходимости отдельно задать цвет текста для читаемости, например оставить светлый в dark через `dark:text-destructive-foreground` или подобрать mix).
2. Проверить отображение callout error в статье/редакторе (light/dark).
3. Коммит: `refactor(theme): prose-callout-error use destructive token`

---

## Phase 4: Контракт generateDestructiveColor (низкий приоритет)

### Task 4.1: Документировать или поддержать частичный override

**Файлы:**
- Modify: `frontend-react/src/theme/accentPresets.ts` (комментарий к `generateDestructiveColor`)

**Шаги:**

1. В JSDoc к `generateDestructiveColor` явно указать: «Explicit override is used only when both `destructive` and `destructiveForeground` are set; partial override is not supported.»
2. Либо (альтернатива): реализовать частичный override: если задано только одно из полей, подставлять второе из вычисленного результата. Тогда в JSDoc описать новое поведение.
3. Коммит: `docs(theme): document generateDestructiveColor override contract` или `fix(theme): support partial destructive override`

---

## Phase 5: Проверка контраста (опционально)

### Task 5.1: Проверка контраста destructive/foreground

**Файлы:**
- Новый: `frontend-react/src/theme/__tests__/destructiveContrast.test.ts` (или рядом с accentPresets)
- Modify: при необходимости `frontend-react/src/theme/accentPresets.ts` (если решим подставлять тёмный foreground для светлых destructive)

**Шаги:**

1. Написать тест или скрипт, который для всех пресетов акцента (light/dark) вызывает `generateDestructiveColor` и проверяет контраст пары (destructive, destructiveForeground) — например, что контраст ≥ 4.5 (WCAG AA). Можно использовать утилиту hsl-to-contrast или аналог.
2. Если найдутся комбинации с низким контрастом — в `generateDestructiveColor` для таких случаев подставлять тёмный foreground (как в `getForegroundForLightness`).
3. Коммит: `chore(theme): assert destructive/foreground contrast or adjust foreground`

---

## Порядок выполнения и чеклист

- **Phase 1** (Tasks 1.1 → 1.4): выполнять строго по порядку; после 1.4 проверить FOUC вручную.
- **Phase 2** (2.1, затем 2.2): после 2.1 можно параллельно с Phase 3.
- **Phase 3** (3.1–3.3): можно делать параллельно после Phase 2.1.
- **Phase 4–5**: по желанию, после основных фиксов.

**Чеклист перед закрытием плана:**

- [ ] При первом заходе (без кэша) нет мигания primary/destructive после гидрации (скрипт ставит дефолты).
- [ ] После смены темы/акцента и перезагрузки кэш применяется (нет мигания).
- [ ] Все деструктивные пункты меню используют `variant="destructive"` где возможно.
- [ ] Нет `bg-red-*`/`text-red-*` в профиле, админке, callout error (используются токены).
- [ ] Контракт `generateDestructiveColor` задокументирован или расширен (частичный override).
- [ ] Тесты и линт проходят.

---

## Execution

**Plan saved to:** `docs/plans/2026-03-07-destructive-theme-global-fix.md`

**Execution options:**

1. **Subagent-driven (this session)** — по одной задаче через subagent, ревью между задачами.
2. **Parallel session** — открыть отдельную сессию с @superpowers:executing-plans и выполнять план чекпоинтами.

Какой вариант предпочитаешь?
