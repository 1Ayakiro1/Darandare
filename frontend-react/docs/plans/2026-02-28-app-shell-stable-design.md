# Дизайн: стабильный App Shell и анимация кнопки «Настройки»

**Дата:** 2026-02-28  
**Статус:** Утверждён по результатам brainstorming.

---

## 1. Цель и контекст

- **Проблема:** При каждой навигации весь shell (rail, вторая панель, футер, TopBar, FAB) ре-рендерится из-за множества подписок на `useLocation()` и из-за того, что layout — родитель `<Outlet />`. Это обрывает анимацию кнопки «Настройки» и даёт лишнюю работу.
- **Цель:** Один подписчик на location в layout; данные о маршруте передаются в shell пропсами; shell-компоненты обёрнуты в `React.memo`. Анимация шестерёнки доигрывается до конца, затем выполняется навигация (кнопка + `onAnimationComplete` → `navigate()`).
- **Граница (вариант B):** Допустимо, что компонент ре-рендерится при смене пропса (pathname); важно убрать лишние подписки и централизовать источник данных.

## 2. Архитектура и поток данных

- **Единственный подписчик:** `AppShellLayoutInner`. Вызывает `useLocation()`, вычисляет: `pathname`, `pathnameNormalized` (через `normalizeCommunityPathname`), `section` (`getSectionFromPath(pathname)`), `isSettingsPage`, `isAdmin`. Эти значения передаёт пропсами в `AppShellLeftCluster`, `AppShellSecondPanel`, `AppShellNav`, `AppShellTopBar`, `AppShellFAB`.
- Дочерние компоненты shell **не** вызывают `useLocation()` / `useParams()` для маршрута; всё необходимое для активных состояний приходит сверху.
- При смене маршрута ре-рендерится только layout (подписан на контекст роутера); он передаёт новые пропсы в пять shell-компонентов. Они обёрнуты в `React.memo` и ре-рендерятся только при изменении своих пропсов.

## 3. Изменения по компонентам

- **AppShellLayoutInner:** единственное место с `useLocation()`; вычисляет и передаёт пропсы перечисленным компонентам; собственную логику (isAdminContext, класс для `/auth`) строит на этих же значениях.
- **AppShellLeftCluster:** убрать `useLocation()`; получать `pathname`, `pathnameNormalized`, `isSettingsPage` (и при необходимости флаг для `/auth`); обёртка `React.memo`.
- **AppShellNav:** убрать `useLocation()` / `useParams()` для активного пункта; получать `pathname`, `pathnameNormalized`, `communityBase` (или готовые флаги); активность по пропсам; `React.memo`.
- **AppShellSecondPanel:** убрать `useLocation()` / `useSearchParams()`; получать `pathname`, `pathnameNormalized`, `search` (или `{ pathname, search }`), при необходимости `section`; логика isActive и секции по пропсам; `React.memo`.
- **AppShellTopBar:** убрать `useLocation()`; получать `pathname`, `isAdmin`, `isSettings`, при необходимости `pathnameNormalized`; крошки и title по пропсам; `React.memo`.
- **AppShellFAB:** убрать `useLocation()`; получать `pathname` или флаг видимости; `React.memo`.
- **RealmSwitcher:** оставить `useParams()` для `realm` или передавать `realm` пропсом из layout — на усмотрение реализации.

## 4. Кнопка «Настройки» — анимация и навигация

- Заменить `<Link>` на **кнопку** (`<button type="button">`). По клику только `setGearPressed(true)`.
- В **onAnimationComplete** у `motion.div` (иконка шестерёнки) вызывать **`navigate(\`${communityBase}/settings\`)`**. Защита от двойного вызова: флаг «уже навигировали» или не вызывать `navigate` повторно в колбэке.
- Доступность: сохранить `aria-label`; активное состояние по пропсу `isSettingsPage`; при желании `role="link"` и объявление цели перехода.
- Перед `navigate` проверять `communityBase` (не вызывать с пустым путём).

## 5. Граничные случаи и тестирование

- **Навигация во время анимации:** если пользователь ушёл до `onAnimationComplete`, вызов `navigate(settingsPath)` допустим. Отмену навигации при «уже ушёл» в базовый дизайн не закладываем.
- **Отсутствие realm:** проверка `communityBase` перед `navigate` в `onAnimationComplete`.
- **Пропсы:** layout передаёт вычисленные значения синхронно; при необходимости в компонентах — значения по умолчанию, чтобы не падать при отсутствии пропа на один кадр.
- **Тесты:** (1) layout при смене location передаёт ожидаемые пропсы. (2) Кнопка «Настройки»: клик не вызывает `navigate` сразу; после вызова колбэка `onAnimationComplete` (или по таймеру) `navigate` вызван с путём настроек; защита от двойного вызова. (3) Shell-компоненты: активные состояния по пропсам без роутера в тесте. (4) Регрессия: существующие тесты навигации и shell.

---

**Следующий шаг:** Implementation plan (writing-plans) → реализация по задачам.
