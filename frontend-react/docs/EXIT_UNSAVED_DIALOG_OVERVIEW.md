# Диалог «Незавершенная статья обнаружена» (exit-unsaved) — обзор

## Что это

Модальное окно, которое показывается при попытке **уйти со страницы создания/редактирования статьи** при наличии несохранённых изменений. Блокирует переход по ссылке, кнопке «Назад» или закрытие вкладки до выбора действия.

**Текст в UI:** «Незавершенная статья обнаружена» + «У вас есть несохранённые изменения. Что вы хотите сделать?»

---

## Где живёт код

Диалог **не вынесен в отдельный компонент**. Он рендерится **внутри страниц** в двух местах:

| Страница | Файл | Строки (приблизительно) |
|----------|------|--------------------------|
| Создание статьи | `src/pages/CreateArticlePage.tsx` | 223–251, 1583–1658 |
| Редактирование статьи | `src/pages/EditArticlePage.tsx` | 104–148, 2602–2665 |

На десктопе используется **Dialog** (Radix), на мобильных — **Drawer** (Vaul). Выбор между ними по `isMobile` (в CreateArticlePage — `useMediaQuery(EDITOR_MOBILE_BREAKPOINT)`).

---

## Когда показывается

### 1. Блокировка перехода (React Router)

- Используется **`useBlocker`** из `react-router`.
- Условие блокировки: **есть несохранённые изменения** и **меняется location** (pathname, search или hash).

**CreateArticlePage:**

```ts
const blocker = useBlocker(
  useCallback(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChanges() &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search ||
        currentLocation.hash !== nextLocation.hash),
    [hasUnsavedChanges],
  ),
)

useEffect(() => {
  if (blocker.state === 'blocked') {
    setShowExitDeleteConfirm(false)
    setShowExitDialog(true)
  }
}, [blocker.state])
```

Как только `blocker.state === 'blocked'`, выставляется `showExitDialog === true` и диалог открывается.

**EditArticlePage** — та же схема: свой `useBlocker` и `useEffect` по `blocker.state`.

### 2. Что считается «несохранёнными изменениями»

**CreateArticlePage** — `hasUnsavedChanges()`:

- `userHasEditedRef.current === true` **и**
- хотя бы одно из: непустой `title`, контент в `blocks`, непустой `excerpt`, есть теги, есть превью-картинка (cropped/selected/original).

**EditArticlePage** — только флаг:

- `userHasEditedRef.current === true`.

`userHasEditedRef` выставляется в `true` при любом изменении пользователем: заголовок, контент, отрывок, теги, превью и т.д. (см. поиск по `userHasEditedRef.current = true` в соответствующих страницах).

### 3. Закрытие вкладки (beforeunload)

На обеих страницах висит обработчик `beforeunload`:

```ts
useEffect(() => {
  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    if (hasUnsavedChanges()) {
      e.preventDefault()
      e.returnValue = ''
      return ''
    }
  }
  window.addEventListener('beforeunload', handleBeforeUnload)
  return () => window.removeEventListener('beforeunload', handleBeforeUnload)
}, [hasUnsavedChanges])
```

При попытке закрыть вкладку браузер показывает свой диалог («Вы уверены?»). Наш диалог при этом не открывается — он только для переходов внутри SPA.

---

## Состояние и разметка

- **`showExitDialog`** — открыт ли диалог.
- **`showExitDeleteConfirm`** — только в **CreateArticlePage**: открыт ли второй шаг «Подтвердить удаление черновика» после нажатия «Удалить».

Разметка одна и та же по структуре:

1. **Шапка:** заголовок (h2 с `id="exit-unsaved-title"`) + кнопка закрытия (X).
2. **Контент:** описание + при необходимости блок с названием черновика/статьи.
3. **Подвал:** кнопки действий (см. ниже).

На мобильных тот же контент рендерится внутри `<Drawer>` вместо `<Dialog>`.

---

## Различия между CreateArticlePage и EditArticlePage

### CreateArticlePage (создание статьи)

- **Заголовок диалога:** `t('draftRecovery.title')` — «Незавершенная статья обнаружена».
- **Описание:** `t('createArticle.unsavedChangesWarning')` — «У вас есть несохранённые изменения…».
- **Кнопки (основной экран):**
  - **Удалить** — переключает на подтверждение (`setShowExitDeleteConfirm(true)`).
  - **Сохранить в черновик** — `handleExitSaveDraft`: сохраняет черновик, сбрасывает блокировку, уходит на список статей или выполняет `blocker.proceed()`.
- **Подтверждение удаления** (`showExitDeleteConfirm === true`):
  - **Подтвердить** — `handleExitDelete`: чистит localStorage (`draft_*`), sessionStorage (`draft_deleted`), сбрасывает форму, закрывает диалог, вызывает `blocker.proceed()` или `navigate(…/articles)`.
  - **Отмена** — возврат к основному экрану диалога.
- **Закрытие по X / клику вне:** `handleExitContinue()` — закрывает диалог и сбрасывает блокировку (`blocker.reset()`), пользователь остаётся на странице.

### EditArticlePage (редактирование статьи)

- **Заголовок:** `t('createArticle.unsavedChangesTitle')` — «Несохранённые изменения» / «Unsaved changes».
- **Описание:** тот же `t('createArticle.unsavedChangesWarning')`.
- **Кнопки (без шага «удалить»):**
  - **Отменить изменения** — `handleExitDiscard`: сбрасывает флаг правок, закрывает диалог, выполняет переход (`blocker.proceed()` или `navigate`).
  - **Продолжить редактирование** — закрывает диалог и остаётся на странице (аналог X).
- Закрытие по X/overlay тоже через `handleExitContinue` (reset блокировки).

---

## Связь с другими сущностями

### DraftRecoveryDialog (отдельный компонент)

- **Файл:** `src/components/DraftRecoveryDialog.tsx`.
- **Провайдер:** `DraftRecoveryProvider.tsx` — при смене location проверяет `localStorage` на ключи `draft_*` и при наличии необработанного черновика показывает **DraftRecoveryDialog** («Обнаружен несохранённый черновик…»).
- **Когда показывается:** при переходе **на** другую страницу (например, в ленту), а не при уходе **с** страницы создания. То есть:
  - **Exit-unsaved диалог** — «ты сейчас на форме и хочешь уйти → что делать с текущими несохранёнными данными?»
  - **DraftRecoveryDialog** — «мы на другой странице и нашли старый черновик в localStorage → восстановить/удалить/сохранить в черновик?»

### Локализация

- `draftRecovery.title`, `draftRecovery.delete`, `draftRecovery.confirm`, `draftRecovery.deleteConfirmDescription`, `draftRecovery.saveToDraft` — используются в CreateArticlePage и в DraftRecoveryDialog.
- `createArticle.unsavedChangesTitle`, `createArticle.unsavedChangesWarning`, `createArticle.keepEditing` — в обоих страницах (EditArticlePage использует ещё `common.discardChanges`).

---

## Итог

- **Что:** диалог при уходе со страницы создания/редактирования статьи с несохранёнными изменениями.
- **Где в коде:** только внутри `CreateArticlePage.tsx` и `EditArticlePage.tsx`, без отдельного компонента.
- **Когда:** при срабатывании `useBlocker` (переход по маршруту) плюс предупреждение при закрытии вкладки через `beforeunload`.
- **Как открывается:** `blocker.state === 'blocked'` → `setShowExitDialog(true)`.
- **Варианты:** на десктопе — Dialog, на мобильных — Drawer; в CreateArticlePage есть второй шаг «Подтвердить удаление», в EditArticlePage — только «Отменить изменения» и «Продолжить редактирование».
