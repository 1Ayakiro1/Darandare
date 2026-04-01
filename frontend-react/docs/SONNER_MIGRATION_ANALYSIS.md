# Глубокий анализ: замена Toast (Radix/shadcn) на Sonner

**Цель:** полная замена текущей системы тостов на Sonner без костылей, техдолга и временных решений.  
**Статус:** миграция выполнена. Тосты: Sonner (`import { toast } from 'sonner'`), тема из themeStore, richColors=false, стили только из переменных темы (см. `@/components/ui/sonner.tsx` и стили `[data-sonner-toast]` в index.css).  
**Источники:** [Sonner](https://sonner.emilkowal.ski/), [shadcn Sonner](https://ui.shadcn.com/docs/components/radix/sonner), [Context7 emilkowalski/sonner](https://context7.com/emilkowalski/sonner), Radix Dialog + Sonner [issue #2690](https://github.com/radix-ui/primitives/issues/2690), текущий код Darandare.

---

## 1. Текущее состояние в проекте

### 1.1. Стек

- **Компоненты (до миграции):** `@/components/ui/toast.tsx` (Radix UI), `use-toast.ts`, `toaster.tsx` — удалены.
- **После миграции:** Sonner, обёртка `@/components/ui/sonner.tsx` (theme от themeStore, richColors=false, offset/mobileOffset). Рендер: `<Toaster />` в `app/root.tsx` и в `HydrateFallback`.
- **Импорты:** везде `import { toast } from 'sonner'`.

### 1.2. API вызовов

Единый формат:

```ts
toast({
  title: string | ReactNode,      // обязательный
  description?: string | ReactNode,
  variant?: 'default' | 'destructive',
  duration?: number,             // редко: 5000, Infinity в ReloadPrompt
  action?: ToastActionElement,    // только ReloadPrompt: кнопка «Перезагрузить»
  dedupeKey?: string,             // только useRateLimitHandler: 'rate-limit'
})
```

- **variant: 'destructive'** — ошибки (свыше 100 вызовов по проекту).
- **duration: Infinity** — один случай: PWA ReloadPrompt (тост с кнопкой действия до перезагрузки).
- **dedupeKey** — один случай: rate limit; при повторном срабатывании тост обновляется и показывается счётчик «(2)».

### 1.3. Специфичные кейсы

| Место | Особенность |
|-------|-------------|
| **ReloadPrompt** | `duration: Infinity`, кастомная кнопка действия (Radix `ToastAction` с `onClick` → `updateServiceWorker(true)`). |
| **useRateLimitHandler** | `dedupeKey: 'rate-limit'` + обновление описания с счётчиком при повторе. |
| **useSessionGuard** | `duration: 5000`, destructive. |
| **Диалоги/Sheets** | ReportDialog, AuthRequiredDialog, DraftRecoveryDialog и др. — тосты могут вызываться из контекста Radix Dialog/Sheet. |

---

## 2. Sonner: возможности и ограничения

### 2.1. API (официальная доки + Context7)

- **Вызов:** `toast(message, options?)` или `toast.success()`, `toast.error()`, `toast.warning()`, `toast.info()`, `toast.promise()`, `toast.loading()`.
- **options:** `description`, `duration` (по умолчанию 4000 мс), **`duration: Infinity`** — поддерживается ([Context7](https://context7.com/emilkowalski/sonner/llms.txt), [toast.mdx](https://github.com/emilkowalski/sonner/blob/main/website/src/pages/toast.mdx)).
- **action:** `{ label: string, onClick: () => void }` или кастомный JSX — подходит для ReloadPrompt (кнопка «Перезагрузить»).
- **id:** опция `id` — повторный вызов с тем же `id` обновляет тост, а не создаёт новый. Покрывает кейс дедупликации rate-limit (вместо `dedupeKey` — явный `id: 'rate-limit'`).
- **Дедупликация со счётчиком:** в Sonner нет встроенного «count». Варианты: либо один тост с `id` и менять текст вручную при повторе (например «Слишком много запросов (2)»), либо отказываться от счётчика и оставлять только обновление текста/описания по тому же `id`.

### 2.2. Toaster (глобальные настройки)

- **position:** top-left, top-center, top-right, bottom-left, bottom-center, bottom-right (по умолчанию bottom-right).
- **theme:** `light` | `dark` | `system` — можно прокинуть из текущего `themeStore` (Zustand), без привязки к next-themes.
- **richColors:** отдельная подсветка success/error/warning/info.
- **visibleToasts:** лимит видимых тостов (у нас сейчас 5 в use-toast).
- **closeButton:** общая кнопка закрытия на тостах.
- **offset / mobileOffset:** отступы.

Текущий Radix viewport: `sm:bottom-0 sm:right-0`, по сути bottom-right — с Sonner по умолчанию совпадает.

### 2.3. Radix Dialog + Sonner (best practice)

В [radix-ui/primitives#2690](https://github.com/radix-ui/primitives/issues/2690): клик по тосту Sonner может трактоваться как клик «вне» Dialog и закрывать диалог. Рекомендация: в `Dialog` (и при необходимости в Sheet) обрабатывать `onPointerDownOutside` и не закрывать, если клик по тосту:

```ts
onPointerDownOutside={(e) => {
  if (e.target instanceof Element && e.target.closest("[data-sonner-toast]")) {
    e.preventDefault();
  }
}}
```

В проекте используются Dialog, Sheet, Drawer (ReportDialog, AuthRequiredDialog, DraftRecoveryDialog, AccountSheet, FriendsSheet и др.). Нужна проверка: в каких из них возможен показ тоста при открытом окне. Там, где тост возможен, — добавить такую обработку, иначе появление тоста может закрывать модалку.

### 2.4. Соответствие текущему API

| Текущее (Radix) | Sonner | Примечание |
|-----------------|--------|------------|
| `toast({ title, description })` | `toast(title, { description })` | Прямое соответствие. |
| `toast({ ..., variant: 'destructive' })` | `toast.error(title, { description })` | Семантика и иконка совпадают. |
| `toast({ ..., variant: 'default' })` | `toast(title, { description })` или `toast.success(...)` по смыслу | Успехи можно явно вызывать как `toast.success`. |
| `toast({ ..., duration: 5000 })` | `toast(..., { duration: 5000 })` | Поддерживается. |
| `toast({ ..., duration: Infinity })` | `toast(..., { duration: Infinity })` | Поддерживается (Context7 + доки). |
| `toast({ ..., action: <ToastAction ... /> })` | `toast(..., { action: { label, onClick } })` | ReloadPrompt: заменить на объект action. |
| `toast({ ..., dedupeKey: 'rate-limit' })` | `toast.error(..., { id: 'rate-limit' })` | Обновление по id; счётчик «(N)» при повторе — реализовать вручную (обновлять тост с тем же id с новым текстом) или упростить без счётчика. |

---

## 3. Стратегия миграции (без костылей)

### 3.1. Подход: полная замена, без промежуточного адаптера

- **Не делать:** обёртку `toastAdapter({ title, description, variant })` поверх Sonner с сохранением старых вызовов навсегда — это лишний слой и двойная поддержка.
- **Делать:** один раз перейти на нативный API Sonner во всех точках вызова.

Шаги:

1. Установить Sonner и добавить компонент Sonner через shadcn: `npx shadcn@latest add sonner`.
2. В корне (root.tsx + HydrateFallback) заменить `<Toaster />` из `@/components/ui/toaster` на `<Toaster />` из `@/components/ui/sonner`, настроить `theme` от themeStore, `position`, `visibleToasts`, при желании `richColors`.
3. Удалить старые файлы: `toast.tsx`, `use-toast.ts`, `toaster.tsx` (после полного переноса вызовов).
4. Заменить все вызовы:
   - Импорт: с `useToast()` / `import { toast } from '@/components/ui/use-toast'` на `import { toast } from 'sonner'`.
   - Формат: `toast({ title, description, variant })` → для ошибок `toast.error(title, { description })`, для остальных `toast(title, { description })` или `toast.success(title, { description })` где уместно.
   - ReloadPrompt: `toast(title, { description, duration: Infinity, action: { label: t('pwa.reload'), onClick: () => updateServiceWorker(true) } })`.
   - useRateLimitHandler: `toast.error(title, { description, id: 'rate-limit' })`; при необходимости счётчика — обновлять текст/description при повторном вызове (Sonner по одному `id` обновляет тост).
5. Проверить все Dialog/Sheet, где может показываться тост при открытом окне, и при необходимости добавить `onPointerDownOutside` с проверкой `[data-sonner-toast]`.
6. Обновить тесты: моки с `useToast` заменить на мок `sonner` (`vi.mock('sonner', () => ({ toast: vi.fn() })`) и при необходимости проверять вызовы `toast.error` / `toast` с нужными аргументами.

### 3.2. Риски и митигация

| Риск | Митигация |
|------|-----------|
| Пропустить вызов или сломать сценарий | Полный поиск по `toast(`, `useToast` и замена по чек-листу (например, из TOASTS_FULL_LIST.md). |
| Диалог закрывается по клику на тост | Единообразная обработка `onPointerDownOutside` в модалках, где возможен тост. |
| Счётчик в rate-limit ведёт себя иначе | Явная логика: при RateLimitError вызывать toast с `id: 'rate-limit'` и при повторе обновлять (например, через возвращаемый id и повторный вызов с тем же id и новым description). Либо не показывать счётчик — только один тост с обновлённым текстом. |
| Тема (light/dark) | Передавать в `<Toaster theme={resolvedTheme} />` из themeStore; Sonner theme не привязан к next-themes. |

### 3.3. Зависимости

- **Удалено:** `@radix-ui/react-toast`, toast.tsx, use-toast.ts, toaster.tsx. Radix Toast нигде не импортируется.
- **Добавляются:** `sonner` (и при установке через shadcn — возможна зависимость `next-themes` для примера в доки; в нашем случае theme берём из themeStore, next-themes не обязателен).

Cloudflare, Supabase, остальные Cursor-плагины на выбор тост-библиотеки не влияют: тосты только на клиенте.

---

## 4. Оценка объёма работ

- **Файлы с вызовами toast/useToast:** ~45 (страницы, компоненты, хуки).
- **Уникальных вызовов toast:** порядка 150+ (много с `variant: 'destructive'`).
- **Спецкейсы:** ReloadPrompt (1), useRateLimitHandler (1), useSessionGuard (1), остальное — однотипная замена title/description/variant.
- **Компоненты UI:** замена 3 файлов (toast, use-toast, toaster) на 1 (sonner от shadcn) + правка root и HydrateFallback.
- **Тесты:** несколько файлов с моками useToast — перевести на мок sonner.

Имеет смысл делать миграцию одним целенаправленным коммитом (или короткой серией), с прогоном всех тестов и ручной проверкой: вход, ошибки, PWA reload, rate limit, модалки с тостами.

---

## 5. Выводы

- **Целесообразность:** замена на Sonner технически возможна и соответствует best practices (доки Sonner, shadcn, Context7, учёт Radix Dialog). Единый API, поддержка `duration: Infinity`, `id` для дедупликации, action для ReloadPrompt, theme от текущего стора — без временных обходных путей.
- **Условие «без костылей»:** выполняется при полной замене вызовов и удалении старого слоя тостов, без сохранения адаптера старого API.
- **Рекомендация:** миграцию проводить по плану выше; перед началом зафиксировать список всех файлов с `toast`/`useToast` и сценарии (в т.ч. из TOASTS_FULL_LIST.md), затем последовательно заменить импорты и вызовы, настроить Toaster и Dialog/Sheet, обновить тесты.

Документ можно использовать как единственный источник истины для плана внедрения Sonner в проекте.
