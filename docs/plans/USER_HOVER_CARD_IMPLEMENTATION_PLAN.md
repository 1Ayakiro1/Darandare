# План внедрения: User Hover Card (превью профиля при наведении)

**Ссылка на анализ:** [docs/ANALYSIS_USER_HOVER_CARD.md](../ANALYSIS_USER_HOVER_CARD.md)

**Цель:** при наведении на автора (карточка статьи, поста, обсуждения, комментария) показывать миниатюру профиля в стиле X; только на десктопе (≥768px), на мобиле — обычная ссылка на профиль.

---

## Обзор фаз

| Фаза | Название | Зависимости | Результат |
|------|----------|-------------|-----------|
| 1 | Основа: store, типы, query key | — | Готовность к компоненту |
| 2 | Компонент UserCardPopover | Фаза 1 | Переиспользуемая карточка |
| 3 | Интеграция в карточки контента | Фаза 2 | Hover на авторах в ленте |
| 4 | Локали и полировка | Фаза 2 | Тексты и a11y |
| 5 | Тесты | Фаза 2–3 | Unit (и при необходимости e2e) |

---

## Фаза 1: Основа (store, типы, query key)

### 1.1 Store

**Файл:** `frontend-react/src/stores/userPopoverStore.ts` (новый)

- Zustand store по аналогии с `hubPopoverStore.ts`.
- Состояние: `openUserId: string | null`.
- Действие: `setOpenUserId(id: string | null)`.
- Назначение: только один открытый user hover card в момент времени.

**Критерий приёмки:** store создан, экспортируется, типы корректны.

---

### 1.2 Типы

**Файл:** `frontend-react/src/types/profile.ts` (или отдельный файл для превью)

- **AuthorRef** (если ещё нет единого типа): минимальный контракт для триггера карточки:
  - `id` или `uuid` (string) — идентификатор пользователя для ссылки и запроса;
  - `username: string`;
  - `nickname?: string`;
  - `tag?: string`;
  - `avatar?: string` (или `avatar_url` — нормализовать при использовании).
- Уже существующие типы в `article.author`, `comment.author` и т.д. можно привести к AuthorRef в местах использования или ввести тип как alias.

**Файл:** данные для контента карточки

- Использовать результат `getProfileHeader`: тип уже есть (`ProfileHeaderResult` → `user` + `stats`). Для отображения в карточке достаточно:
  - `user`: id, uuid, username, tag, bio, avatarUrl;
  - `stats`: followers, following.

**Критерий приёмки:** AuthorRef (или эквивалент) описан и используется в сигнатурах; контент карточки опирается на существующие типы профиля.

---

### 1.3 Query key для профиля (header/preview)

**Файл:** `frontend-react/src/lib/queryConstants.ts`

- Добавить ключ для кэша профиля по userId + realm:
  - `profileHeader(userId: string, realmKey?: RealmKey): readonly ['profile-header', string, string]`.
- Использовать в UserCardPopover при вызове `getProfileHeader(userId, realmId)`.

**Критерий приёмки:** в queryConstants есть `profileHeader`; инвалидацию при смене профиля/реалма можно делать по префиксу при необходимости.

---

### 1.4 (Опционально) Follow-статус в карточке

- Кнопка «Подписаться»/«Отписаться» требует знать, подписан ли текущий пользователь на автора.
- **Вариант A:** в контенте карточки после загрузки `getProfileHeader` вызывать `checkFollowStatus(profileUserId, currentUser.id)` при наличии текущего пользователя; результат кэшировать в отдельном query (например `followStatus(userId)`) с коротким staleTime или хранить в состоянии компонента.
- **Вариант B:** позже ввести `getProfilePreview`, который возвращает и `is_following`; тогда один запрос заменит header + checkFollowStatus.

**В плане:** реализовать Вариант A (checkFollowStatus при открытой карточке, опционально с query key `followStatus(followingId)`), чтобы кнопка Follow работала без нового API.

**Критерий приёмки:** решение по follow зафиксировано (A или отложить кнопку до getProfilePreview); при выборе A — вызов checkFollowStatus и кэш/состояние для отображения кнопки.

---

## Фаза 2: Компонент UserCardPopover

### 2.1 Структура компонента

**Файл:** `frontend-react/src/components/community/UserCardPopover.tsx` (новый)

- **Props:**
  - `user: AuthorRef` (id/uuid, username, nickname?, tag?, avatar?);
  - `children?: React.ReactNode` (кастомный триггер);
  - `className?: string`.
- **Поведение:**
  - Если `useMediaQuery(MOBILE_BREAKPOINT)` === true: рендерить только `children` или `Link` к профилю (без HoverCard). Ссылка: `getProfilePath(realmSlug, user.uuid ?? user.id)`.
  - Если false: обёртка в `HoverCard` (Radix), controlled: `open = openUserId === user.id`, `onOpenChange` → `setOpenUserId(next ? user.id : null)`.
- **Триггер (десктоп):** по умолчанию `Link` к профилю с текстом/аватаром (как в HubCardPopover); при наличии `children` — использовать их.
- **Задержки:** openDelay 300, closeDelay 150 (как у HubCardPopover).
- **HoverCardContent:** side="bottom", align="start", className с w-80, sideOffset 8; при необходимости avoidCollisions.

**Критерий приёмки:** на десктопе при наведении открывается карточка; на мобиле только ссылка; один открытый popover глобально.

---

### 2.2 Контент карточки (UserCardContent)

**Внутри UserCardPopover:** внутренний компонент (или функция), который получает `userId` и `open`.

- **Запрос данных:** `useQuery` с ключом `queryKeys.profileHeader(userId, realmKey)`, `queryFn: () => getProfileHeader(userId, realmId)`, `enabled: open`, `staleTime: 3 * 60 * 1000` (3 мин). Realm: `useRealmId()`, realmKey для queryKey — из `useRealmSlugOrDefault()` или маппинг.
- **Состояния:**
  - `!open` → return null.
  - Ошибка запроса → короткое сообщение (например ключ `common.loadError` или аналог).
  - Загрузка → скелетон (аватар + строки), визуально как в HubCardContent.
  - Успех → разметка карточки (см. ниже).
- **Разметка при успехе:**
  - Аватар (крупно), имя (nickname || username), @tag при наличии.
  - Био: line-clamp-2, muted.
  - Строка «N подписчиков · M подписок» (или отдельно; локали).
  - Кнопка «Подписаться» / «Отписаться» (если не свой профиль; свой — не показывать). При клике: followUser/unfollowUser, затем invalidateQueries по profileHeader и при необходимости followStatus.
  - Ссылка/кнопка «Профиль» → `getProfilePath(realmSlug, user.uuid)` (открыть в той же вкладке или как сейчас).
- **Follow-статус:** при открытой карточке и наличии currentUser вызвать checkFollowStatus (см. фазу 1.4); отображать кнопку в зависимости от результата; после toggle — инвалидировать кэш и при необходимости обновить локальный follow-статус.

**Критерий приёмки:** скелетон, ошибка и полный контент отображаются; кнопка Follow и ссылка «Профиль» работают; realm учитывается в запросе и ссылках.

---

### 2.3 Стили и a11y

- Аватар: компоненты `Avatar`, `AvatarImage`, `AvatarFallback`; URL через `normalizeR2Url` при необходимости.
- Кнопки: `Button` из UI; иконка UserPlus (Lucide) для подписки.
- Карточка: ширина w-80, отступы как у HubCardContent; без лишних глобальных стилей.
- a11y: оставить семантику Radix; не вешать aria-hidden на контейнер с фокусом; при необходимости добавить aria-label для кнопки Follow/«Профиль».

**Критерий приёмки:** внешний вид согласован с дизайн-системой; предупреждений aria в консоли нет.

---

## Фаза 3: Интеграция в карточки контента

### 3.1 ArticleCard

**Файл:** `frontend-react/src/components/ArticleCard.tsx`

- Обернуть блок автора (Link с аватаром + обёртка с именем) в `UserCardPopover`.
- Передать `user` в формате AuthorRef: `{ uuid: article.author?.uuid ?? article.author?.id, username: authorName, nickname: article.author?.nickname, tag: article.author?.tag, avatar: article.author?.avatar }` (привести id к string, учесть отсутствие uuid в старых данных).
- Триггер: текущий `Link` + аватар + имя остаются внутри `UserCardPopover` как children на десктопе; на мобиле UserCardPopover рендерит только Link (без HoverCard), структура блока автора не ломается.

**Критерий приёмки:** наведение на автора в карточке статьи открывает превью; клик по ссылке ведёт в профиль; на мобиле только переход по ссылке.

---

### 3.2 ArticleCardSquare

**Файл:** `frontend-react/src/components/ArticleCardSquare.tsx`

- Аналогично ArticleCard: обернуть блок с автором в `UserCardPopover`, передать author как AuthorRef.
- Сохранить текущую вёрстку (аватар + имя); children — текущая ссылка/блок.

**Критерий приёмки:** то же поведение, что и у ArticleCard.

---

### 3.3 PostCard

**Файл:** `frontend-react/src/components/community/PostCard.tsx`

- Найти блок, по клику на который вызывается `navigate(getProfilePath(realmSlug, author.id))` (или аватар/имя автора).
- Обернуть этот блок в `UserCardPopover` с `user` из `localPost.author` (id, username, nickname, avatar_url → привести к AuthorRef: uuid/id как string, avatar из avatar_url).
- На мобиле оставить только навигацию по клику.

**Критерий приёмки:** hover по автору поста открывает карточку; клик ведёт в профиль; мобил — без hover-карточки.

---

### 3.4 DiscussionCard

**Файл:** `frontend-react/src/components/community/DiscussionCard.tsx`

- Если есть кликабельный автор (ссылка на профиль или область с navigate), обернуть в `UserCardPopover`.
- `user`: из `discussion.author` (привести к AuthorRef: id/uuid, username, nickname, tag, avatar_url → avatar).

**Критерий приёмки:** при наличии ссылки на автора — hover открывает превью; иначе без изменений.

---

### 3.5 CommentCard

**Файл:** `frontend-react/src/components/article-page/comments/CommentCard.tsx`

- Обернуть ссылку на автора (Link с аватаром и именем) в `UserCardPopover`.
- `user`: `comment.author` (uuid ?? id, username, avatar и т.д. в формате AuthorRef).
- Учесть передачу `getProfilePath` из родителя; внутри UserCardPopover использовать `useRealmSlugOrDefault()` и `getProfilePath` из `@/lib/realms` для консистентности.

**Критерий приёмки:** наведение на автора комментария открывает карточку; клик — в профиль; на мобиле только переход.

---

### 3.6 Сводка по интеграции

- Во всех точках: на мобиле (useMediaQuery внутри UserCardPopover) HoverCard не рендерится — только ссылка/клик. Дополнительная проверка isMobile в родителях не требуется.
- Единый контракт: AuthorRef с минимальным набором полей; при отсутствии uuid использовать id (string). Нормализация avatar vs avatar_url — в одном месте (в компоненте или в маппинге при передаче user).

---

## Фаза 4: Локали и полировка

### 4.1 Локали

**Файлы:** `frontend-react/src/locales/ru.json`, `frontend-react/src/locales/en.json`

- Добавить ключи (в секции profile или common, по соглашению проекта):
  - Подписаться / Subscribe
  - Отписаться / Unfollow
  - Подписчики / Followers (с подстановкой count)
  - Подписки / Following (с подстановкой count)
  - Профиль / Profile (для кнопки/ссылки в карточке)
- При необходимости: «Не удалось загрузить» уже есть (common.loadError или аналог).

**Критерий приёмки:** все тексты в карточке берутся из i18n; RU/EN отображаются корректно.

---

### 4.2 Полировка

- Проверить порядок фокуса и закрытие карточки при Tab (Radix по умолчанию).
- Убедиться, что при быстром наведении на несколько авторов открывается только одна карточка (store).
- Проверить позиционирование у краёв экрана (avoidCollisions, side/align).

**Критерий приёмки:** нет визуальных багов и регрессий на десктопе и мобиле.

---

## Фаза 5: Тесты

### 5.1 Unit: UserCardPopover

**Файл:** `frontend-react/src/components/community/UserCardPopover.test.tsx` (новый)

- Моки: `useMediaQuery` → false (десктоп), `getProfileHeader`, `checkFollowStatus` (если используется), `useAuthStore`, `useRealmId` / `useRealmSlugOrDefault`, router.
- Кейсы:
  - На мобиле (useMediaQuery true) рендерится только ссылка, без HoverCard content.
  - На десктопе при open отображается скелетон, затем контент после успешного запроса.
  - При ошибке запроса отображается сообщение об ошибке.
  - Кнопка Follow/«Профиль» присутствует в контенте при успехе (и при необходимости isFollowing).
- Использовать тестовые утилиты проекта (createTestQueryClient, AllThemesProvider при необходимости).

**Критерий приёмки:** тесты зелёные, покрывают основные сценарии и мобил/десктоп.

---

### 5.2 (Опционально) Интеграционные / e2e

- Сценарий: открыть ленту статей, навести на автора, проверить появление карточки и наличие аватара/имени/кнопки. При необходимости — Playwright в рамках существующей e2e-инфраструктуры.

**Критерий приёмки:** при наличии e2e — сценарий добавлен и проходит.

---

## Чеклист перед завершением

- [ ] userPopoverStore создан и используется.
- [ ] AuthorRef (или эквивалент) определён; контент карточки типизирован.
- [ ] queryKeys.profileHeader добавлен; getProfileHeader вызывается с realmId.
- [ ] UserCardPopover рендерит HoverCard только при !isMobile; на мобиле только Link.
- [ ] В карточке: скелетон, ошибка, контент (аватар, имя, @tag, bio, подписчики/подписки, Follow, «Профиль»).
- [ ] Follow: checkFollowStatus + followUser/unfollowUser + инвалидация кэша (или отложено до getProfilePreview).
- [ ] Интеграция: ArticleCard, ArticleCardSquare, PostCard, DiscussionCard, CommentCard.
- [ ] Локали добавлены; a11y без регрессий.
- [ ] Unit-тесты на UserCardPopover; при необходимости e2e.

---

## Отложенные улучшения (вне текущего плана)

- **getProfilePreview:** лёгкий API (один запрос: профиль + followers_count + following_count + is_following). После внедрения переключить UserCardContent на него и убрать отдельный вызов checkFollowStatus при желании.
- Расширение на другие места (сайдбары, списки авторов) — по тому же паттерну: обёртка в UserCardPopover с AuthorRef.
- Опционально: открытие карточки по фокусу (Tab) с корректной ролью (dialog) и управлением фокусом для a11y.

---

## Порядок выполнения (рекомендуемый)

1. Фаза 1.1 — userPopoverStore.  
2. Фаза 1.2 — типы AuthorRef / использование существующих.  
3. Фаза 1.3 — queryKeys.profileHeader.  
4. Фаза 1.4 — решение по Follow (checkFollowStatus + кэш или отложить кнопку).  
5. Фаза 2 — UserCardPopover + UserCardContent целиком.  
6. Фаза 4.1 — локали (можно параллельно с фазой 2).  
7. Фаза 3.1 → 3.2 → 3.3 → 3.4 → 3.5 — интеграция по одному компоненту с проверкой.  
8. Фаза 4.2 — полировка.  
9. Фаза 5 — тесты.

После каждой фазы — быстрая проверка в браузере (десктоп + мобильный вид), затем переход к следующей.
