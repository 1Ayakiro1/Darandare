# Разбор UI комментариев V0 (`b_eEEKdsqsich-1772300442097`)

Краткий разбор компонентов из папки V0: недостатки, баги, безопасность, производительность и что править перед интеграцией в Darandare.

---

## 1. Структура и файлы

- `comment-section.tsx` — секция: заголовок, композер, список комментариев
- `comment-card.tsx` — карточка комментария (рекурсия для ответов), реакции, меню, редактирование
- `comment-composer.tsx` — поле ввода + отправка
- `types.ts` — Author, Comment, Reaction, CommentSectionProps
- `utils.ts` — formatRelativeTime
- `index.ts` — реэкспорты

Все строки интерфейса на английском, без i18n.

---

## 2. Баги и ошибки

### 2.1 Опечатка в импорте (lucide-react)

В `comment-composer.tsx`:

```ts
import { SendHorizonal } from "lucide-react"
```

В lucide-react экспортируется **SendHorizontal** (с «i»). Нужно заменить на `SendHorizontal`, иначе сборка/типы могут падать.

### 2.2 `DropdownMenuItem` без варианта `destructive`

В `comment-card.tsx`:

```tsx
<DropdownMenuItem variant="destructive" onClick={() => onDelete(comment.id)}>
```

В нашем `frontend-react/src/components/ui/dropdown-menu.tsx` у `DropdownMenuItem` нет пропа `variant` (только `inset`). Свойство игнорируется, пункт не выделяется как опасный.

**Исправление:** задать стиль через `className`, например:

```tsx
<DropdownMenuItem
  className="text-destructive focus:text-destructive focus:bg-destructive/10"
  onClick={() => onDelete(comment.id)}
>
```

### 2.3 Инициалы при пустом `username`

В `comment-card.tsx` и `comment-composer.tsx`:

```ts
const initials = comment.author.username
  .split(" ")
  .map((n) => n[0])
  .join("")
  .toUpperCase()
  .slice(0, 2)
```

При `username === ""` получится пустая строка, аватар без букв. Лучше добавить запасной вариант: `...slice(0, 2) || "?"`.

### 2.4 Редактирование: рассинхрон с сервером

`editText` инициализируется как `useState(comment.text)`. При обновлении `comment` с сервера (например, после редактирования с другого устройства) локальный `editText` не обновляется, пока пользователь не выйдет из режима редактирования. Для продакшена можно синхронизировать через `useEffect` при смене `comment.id`/`comment.text` или при выходе из режима редактирования.

---

## 3. Безопасность

- Текст комментария и имена выводятся через JSX (`{comment.text}`, `{comment.author.username}`), не через `dangerouslySetInnerHTML` — риска XSS нет при условии, что бэкенд не отдаёт HTML в этих полях.
- Валидация длины на клиенте (`slice(0, maxLength)`) есть; лимиты и санитизация должны дублироваться на бэкенде.
- Реакции/эмодзи приходят как строки и отображаются как текст — при ограничении на бэкенде списком допустимых эмодзи риски минимальны.

---

## 4. Производительность

- **countComments** в `comment-section.tsx` вызывается на каждый рендер и обходит всё дерево. При больших ветках лучше считать один раз и кэшировать (например, `useMemo` по `comments`).
- **Рекурсия без виртуализации:** длинные ветки ответов дают много DOM-узлов. Как и в текущем `ArticleComments`, при очень глубоких тредах возможны лаги; виртуализация — отдельная задача.
- **CommentCard** не обёрнут в `React.memo`. Любое обновление родителя (например, добавление комментария) перерисовывает все карточки. Имеет смысл обернуть в `memo` с кастомным сравнением по `comment.id` и ключевым полям, если появятся проблемы с FPS.

---

## 5. A11y

- Секция: `aria-label="Comments"` — ок.
- Карточка: `role="article"`, `aria-label={`Comment by ${comment.author.username}`}` — ок.
- Кнопки «Reply», «Add reaction», «More actions», «Collapse»/«Show N replies» с подписями/aria-label — ок.
- В режиме редактирования есть `aria-label="Edit comment"`.
- Счётчик символов и кнопка отправки в композере помечены разумно.
- Для пустого состояния и «Sign in to join…» можно добавить `role="status"` или сохранить семантику секции, как сейчас.

Критичных пробелов по a11y не видно; при интеграции стоит проверить фокус после отправки/редактирования и закрытия меню.

---

## 6. Интеграция с Darandare

### 6.1 Модель данных

- **V0:** дерево `Comment[]` с вложенными `replies`, `reactions: Record<string, { emoji, count, hasReacted }>`, `Author` с `id, username, avatarUrl`.
- **Текущий API:** плоский список с `parent_id`, дерево строится на фронте; реакции и автор могут отличаться по полям.

Нужен слой маппинга: из `RemoteComment[]` и дерева, которое вы уже строите в `ArticleComments`, в тип V0 `Comment[]`, и обратно — при отправке/редактировании/удалении/реакциях вызывать существующие методы `createComment`, `updateComment`, `deleteComment`, `reactToComment` и обновлять кэш TanStack Query.

### 6.2 Реакции

V0 предполагает toggle: один вызов `onReact(commentId, emoji)` — добавить или снять реакцию. Нужно проверить, что `reactToComment` в `@/api/comments` поддерживает такой сценарий (добавление/удаление одной реакции по эмодзи).

### 6.3 Стили и тема

V0 использует классы в духе shadcn: `border-border`, `text-muted-foreground`, `bg-card`, `ring-ring` и т.д. В проекте уже есть тема и CSS-переменные; после копирования компонентов в `frontend-react` достаточно убедиться, что пути импортов `@/components/ui/*` и `@/lib/utils` совпадают. Отдельно можно унифицировать отступы и радиусы с текущим блоком комментариев (например, `rounded-[var(--radius-lg)]`, `bg-surface-subtle`), чтобы визуально совпадать с `ArticleComments`.

### 6.4 i18n

По правилам проекта UI на русском, тексты — через `useTranslation()`. Все строки из V0 нужно вынести в ключи в `src/locales/{en,ru}.json` и заменить в компонентах, в том числе:

- «Comments», «Comment», «No comments yet. Be the first to share your thoughts.»
- «Edit», «Delete», «Report», «Reply», «Collapse», «Show N replies», «Save», «Cancel»
- «Sign in to join the conversation.», «Write a comment…», «Comment» (кнопка), «React», «Add reaction»
- В `utils.ts`: «just now», «5m ago», «3h ago» и т.д. — лучше вынести в локали и при необходимости учитывать язык в `formatRelativeTime(t, date)`.

---

## 7. Чек-лист перед использованием в проде

| Задача | Статус |
|--------|--------|
| Исправить импорт: `SendHorizonal` → `SendHorizontal` | ✅ (V0 composer не переносился; используется текущий блок ввода) |
| Заменить `variant="destructive"` на `className` для пункта Delete | ✅ (CommentCard: `className="... text-destructive focus:bg-destructive/10"`) |
| Инициалы: fallback при пустом username | ✅ (`getInitials()` в CommentCard) |
| Подключить i18n для всех строк и для formatRelativeTime | ✅ (все строки через `t()`, время через `formatCommentTimestamp` из ArticleComments) |
| Маппинг RemoteComment ↔ дерево (автор, реакции) | ✅ (дерево строится в ArticleComments, CommentCard получает CommentNode) |
| Подключить onSubmit/onEdit/onDelete/onReport/onReact к API и кэшу | ✅ (мутации и модалки в ArticleComments, колбэки в CommentCard) |
| По желанию: useMemo для countComments, React.memo для CommentCard | ⬜ (при необходимости) |
| Синхронизация editText с comment.text при обновлении с сервера | ✅ (`useEffect` в CommentCard по comment.id/comment.text/isEditing) |

---

## 8. Итог

UI комментариев V0 неплохо подходит для переноса в Darandare: структура понятная, a11y и безопасность в порядке. Обязательно поправить импорт иконки, стиль пункта «Delete» и инициалы; затем — маппинг данных, API-колбэки и локализация. После этого блок можно подключать рядом с текущим `ArticleComments` (или вместо него) с учётом единого стиля и темы.
