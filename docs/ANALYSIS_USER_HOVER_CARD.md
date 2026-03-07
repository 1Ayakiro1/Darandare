# Глубокий анализ: User Hover Card (превью профиля при наведении)

**Цель:** при наведении на пользователя (автор в карточке статьи, поста, обсуждения, комментария) показывать миниатюру профиля в стиле X (Twitter), **только на десктопе**; на мобильных устройствах hover-карточка не показывается (нет hover).

**Статус:** только анализ, без изменений кода. Реализация — отдельным шагом.

---

## 1. Контекст и референс (X.com)

По скриншоту и типичному поведению X:

- **Триггер:** имя/аватар пользователя (ссылка на профиль).
- **Содержимое карточки:**
  - Аватар (крупно), опционально фоновый баннер.
  - Кнопка «Follow» / «Подписаться» (основное действие).
  - Имя + верификация (у нас можно опустить или заменить на роль).
  - Handle: @username / @tag.
  - Био (короткое, 1–2 строки).
  - Счётчики: «X Following», «Y Followers».
  - Вторичная кнопка: «Profile Summary» / «Перейти в профиль».
- **Поведение:** появление с задержкой (openDelay), исчезновение с closeDelay при уходе курсора; одна карточка в момент времени; позиционирование (side/align) чтобы не вылезать за экран.

В нашем случае достаточно: аватар, имя, @tag, био (line-clamp), подписчики/подписки, кнопка «Подписаться»/«Отписаться», ссылка «Профиль».

---

## 2. Best practices (UX, a11y, производительность)

### 2.1 UX

- **Триггер:** ссылка на профиль (имя и/или аватар) — привычный паттерн.
- **Задержки:** openDelay ~300–700 ms (как у Radix по умолчанию 700 ms; у HubCardPopover 300 ms), closeDelay 100–300 ms, чтобы не мигало при движении между триггером и карточкой.
- **Размер:** фиксированная ширина (256–320 px), контент по высоте (bio line-clamp, скролл при необходимости).
- **Один открытый:** глобальное состояние (как `hubPopoverStore`), чтобы не было нескольких карточек сразу.

Источники: [Shadcn Hover Card](https://ui.shadcn.com/docs/components/hover-card), [Radix Hover Card](https://www.radix-ui.com/primitives/docs/components/hover-card), веб-поиск по «user hover card profile preview UX best practices».

### 2.2 Мобильные устройства

- **Hover на тач-устройствах отсутствует.** Radix HoverCard рассчитан на hover; на touch при тапе возможны пассивные listener и т.д. ([Issue #2278](https://github.com/radix-ui/primitives/issues/2278)).
- **Рекомендация:** не показывать hover-карточку на мобиле. Вместо неё остаётся обычная ссылка на профиль (tap → переход).
- **Реализация:** рендерить HoverCard-обёртку только когда `!isMobile`. Использовать существующий `useMediaQuery(MOBILE_BREAKPOINT)` и константу `MOBILE_BREAKPOINT = '(max-width: 767px)'` из `src/lib/constants.ts`. Ниже 768px — только `Link` на профиль, без HoverCard.

### 2.3 Доступность (a11y)

- Radix: Hover Card **ignored by screen readers**; контент не объявляется при фокусе. Это осознанный выбор для «preview for sighted users».
- Если внутри карточки есть интерактив (кнопки Follow, «Профиль»), при открытии по Tab фокус может оказаться внутри контента; тогда роль по умолчанию (tooltip) не подходит — для интерактивного контента предпочтителен `role="dialog"` и управление фокусом.
- Практика: оставить семантику Radix; при необходимости донастроить `aria-describedby`/роль у контента и убедиться, что кнопки в карточке доступны с клавиатуры при открытии по Tab (Radix поддерживает Tab для open/close).
- Отдельно: в проекте уже есть предупреждение «Blocked aria-hidden on an element because its descendant retained focus» (Sheet и кнопка внутри). У hover-карточки контент в портале; при открытии по hover фокус остаётся на триггере — конфликта с aria-hidden по текущей схеме быть не должно, но при добавлении открытия по фокусу нужно не вешать aria-hidden на предка сфокусированного элемента.

---

## 3. Текущее состояние кодовой базы

### 3.1 Где показывается автор (триггеры для hover card)

| Место | Компонент | Данные автора | Ссылка на профиль |
|-------|-----------|----------------|-------------------|
| Карточка статьи | `ArticleCard.tsx` | `article.author` (uuid, username, nickname, avatar) | `Link` к `getProfilePath(realmSlug, article.author.uuid)` |
| Квадратная карточка статьи | `ArticleCardSquare.tsx` | то же | то же |
| Карточка поста | `PostCard.tsx` | `localPost.author` (id, username, nickname, avatar_url) | `navigate(getProfilePath(..., author.id))` |
| Карточка обсуждения | `DiscussionCard.tsx` | `discussion.author` (username, nickname, tag, avatar_url) | есть ссылка по автору |
| Комментарий (статья) | `CommentCard.tsx` | `comment.author` (id, uuid, username, avatar) | `Link` к `getProfilePath(realmSlug, comment.author.uuid ?? id)` |
| Сайдбары, списки | `SidebarTopAuthors`, `ArticlesMobileSidebarContent`, и др. | id/username | `getProfilePath` |

Единый примитив: обёртка «триггер (имя/аватар) + при hover карточка». Триггер везде — ссылка на профиль; данные автора приходят из родителя (article/post/discussion/comment).

### 3.2 Существующий паттерн: HubCardPopover

- **Компонент:** `src/components/community/HubCardPopover.tsx`.
- **Стек:** Radix `@radix-ui/react-hover-card` через `@/components/ui/hover-card` (HoverCard, HoverCardTrigger, HoverCardContent).
- **Состояние:** `useHubPopoverStore` — один открытый хаб (`openHubId`); при открытии другого предыдущий закрывается.
- **Данные:** при `open === true` запрос `getHubById(hubId, realmId)` по `queryKeys.hubById(hubId)` + realmId; скелетон при загрузке, ошибка при isError, контент: аватар, имя, @slug, описание, подписчики, кнопка Subscribe.
- **Триггер:** по умолчанию `Link` к `/community/hubs/${hub.slug}` с именем хаба; можно передать `children`.
- **Задержки:** openDelay 300, closeDelay 150.

Для пользователя логично сделать симметричный компонент `UserCardPopover` (или `ProfileHoverCard`) с глобальным store `userPopoverStore` (один открытый userId), теми же задержками и включением только при `!isMobile`.

### 3.3 API профиля

- **getUserProfileMinimal(userId, realmId)** — `api/profile.ts`: id, username, nickname, tag, avatar. Мало для карточки (нет bio, followers/following).
- **getProfileHeader(userId, realmId)** — вызывает `getUserProfile(..., { lists: false })`: user (id, uuid, username, tag, bio, memberSince, avatarUrl, coverImageUrl), stats (publishedArticles, totalComments, followers, following, postsCount, discussionsCount), highlights. Достаточно для превью.
- **Минус getProfileHeader для hover:** при `lists: false` всё равно несколько запросов: realm_profile или profiles, articles count, follows (following list + followers count), posts/discussions count, getProfileStatsCounts (comments). Для десятков карточек на ленте это тяжёловато при первом наведении на каждого автора.
- **Рекомендация по API:**
  - **Вариант A:** использовать `getProfileHeader` с агрессивным кэшем (staleTime 2–5 мин, queryKey по userId + realmId). Плюс: без нового API. Минус: первое наведение на «холодного» автора может быть заметно по задержке.
  - **Вариант B (предпочтительно для масштаба):** ввести лёгкий метод **getProfilePreview(userId, realmId)** (или RPC), возвращающий только: id, username, nickname, tag, bio (например первые 120–160 символов), avatar, followers_count, following_count, is_following (для текущего пользователя). Один запрос к БД (profiles/realm_profiles + один count для followers/following и флаг подписки). В queryConstants добавить ключ `profilePreview(userId, realmId)`.

Типы: общий интерфейс «AuthorRef» (id/uuid, username, nickname?, tag?, avatar?) уже есть по факту в article.author, comment.author и т.д.; для контента карточки — отдельный тип ProfilePreview (или переиспользовать урезанный ProfileUser + stats).

### 3.4 Follow

- **api/follow.ts:** `followUser(followingId)`, `unfollowUser(followingId)` через RPC `toggle_follow`. Для кнопки в карточке нужен хук типа `useFollow()` с мутацией и списком «на кого подписан текущий пользователь» (или isFollowing(userId)); инвалидация после toggle — обновить кэш profile preview и, при необходимости, список подписок в профиле.

### 3.5 Realm

- Профиль может быть realm-scoped (realm_profiles). Текущий realm: `useRealmId()`, `useRealmSlugOrDefault()` из `@/hooks/useRealm`. В запрос превью и в queryKey нужно передавать realmId (или slug), как в HubCardPopover с hub.

### 3.6 Стили и UI

- Текущий `hover-card.tsx`: ширина по умолчанию не задана; в HubCardPopover задают `className="w-80"`. Для пользователя подойдёт w-80 (320px) или как в референсе ~300px.
- Аватар: `Avatar`, `AvatarImage`, `AvatarFallback` из `@/components/ui/avatar`; нормализация URL через `normalizeR2Url` (как в HubCardPopover).
- Кнопки: `Button` из shadcn; иконки — Lucide (например UserPlus для подписки).

---

## 4. Технические решения (рекомендации)

### 4.1 Компонент

- **Имя:** `UserCardPopover` (или `ProfileHoverCard`) в `src/components/community/UserCardPopover.tsx` (рядом с HubCardPopover).
- **Props:** `user: AuthorRef` (минимально id/uuid, username, nickname?, tag?, avatar?), `children?`, `className?`. Если children не передан — рендерить `Link` к `getProfilePath(realmSlug, user.uuid ?? user.id)` с именем и/или аватаром.
- **Условие рендера:** только при `!isMobile` (useMediaQuery(MOBILE_BREAKPOINT)). На мобиле рендерить только `children` или обычный `Link` без HoverCard.

### 4.2 Глобальное состояние

- **Store:** `userPopoverStore` (Zustand): `openUserId: string | null`, `setOpenUserId(id: string | null)`. По аналогии с hubPopoverStore. При открытии другой карточки закрывать предыдущую.

### 4.3 Запрос данных

- **Сейчас:** использовать `getProfileHeader(userId, realmId)` с queryKey `['profile-header', userId, realmId ?? '']`, enabled: open, staleTime 2–5 мин.
- **Позже:** при появлении `getProfilePreview` переключить контент карточки на него и ключ `profilePreview(userId, realmId)`.

### 4.4 Контент карточки (внутренний компонент)

- Скелетон при isLoading (как у HubCardContent).
- При ошибке — короткое сообщение (как у HubCardContent).
- Успех: аватар, имя (nickname || username), @tag, bio (line-clamp-2), «N подписчиков / M подписок», кнопка Follow/Unfollow (если не свой профиль), кнопка/ссылка «Профиль».
- Кнопка Follow: вызов хука follow (toggle), затем invalidateQueries по profile preview и при необходимости подпискам.

### 4.5 Места внедрения

- **ArticleCard:** обернуть блок с автором (Link + аватар + имя) в `UserCardPopover` с `user={article.author}` (привести к AuthorRef с uuid).
- **ArticleCardSquare:** то же.
- **PostCard:** обернуть кликабельного автора в `UserCardPopover` с данными из `localPost.author`.
- **DiscussionCard:** при наличии ссылки на автора — обёртка с данными discussion.author.
- **CommentCard:** обёртка вокруг ссылки на автора с comment.author.

Во всех случаях на мобиле остаётся только ссылка, без HoverCard.

### 4.6 Конфликты и риски

- **Производительность:** много карточек на странице — много подписок на store и условных запросов. Запрос только при `open === true` и один открытый popover уже ограничивают нагрузку. Оптимизация — лёгкий getProfilePreview.
- **Раскладка и скролл:** контент в портале (как у Radix), избегать коллизий через avoidCollisions; side/align как у HubCardPopover (side="bottom", align="start") или подобрать по макету.
- **aria-hidden:** не вешать на предка сфокусированного элемента; для чисто hover-открытия фокус остаётся на триггере — проблемы не ожидаются.

---

## 5. Зависимости и миграции

- **Нет новых npm-зависимостей:** Radix Hover Card уже используется (HubCardPopover).
- **Supabase:** без изменений при использовании getProfileHeader. При введении getProfilePreview — один новый метод в api/profile.ts (и при желании RPC для минимального набора полей + followers_count + is_following).
- **Локали:** ключи для «Подписаться», «Отписаться», «Подписчики», «Подписки», «Профиль», «Не удалось загрузить» (часть уже есть в feedSettings/common).

---

## 6. План реализации

**Детальный пошаговый план внедрения:** [docs/plans/USER_HOVER_CARD_IMPLEMENTATION_PLAN.md](plans/USER_HOVER_CARD_IMPLEMENTATION_PLAN.md)

Кратко:
1. **Store:** добавить `userPopoverStore` (openUserId).
2. **API (опционально):** ввести `getProfilePreview(userId, realmId)` и queryKey; иначе — использовать getProfileHeader с кэшем.
3. **Компонент UserCardPopover:** по аналогии с HubCardPopover: HoverCard + controlled open от userPopoverStore, контент с запросом по userId + realmId, скелетон/ошибка/контент, кнопка Follow и ссылка «Профиль». Рендер HoverCard только при `!useMediaQuery(MOBILE_BREAKPOINT)`.
4. **Типы:** AuthorRef (или расширить существующий тип автора) для триггера; тип для данных превью (из getProfileHeader или getProfilePreview).
5. **Внедрение:** ArticleCard, ArticleCardSquare, PostCard, DiscussionCard, CommentCard — оборачивать блок автора в UserCardPopover, на мобиле — только Link.
6. **Тесты:** unit для UserCardPopover (отображение скелетона, контента, скрытие на мобиле при mock useMediaQuery); при необходимости e2e для «наведение → появление карточки».

---

## 7. Итог

- **Что делаем:** превью профиля при наведении на автора (имя/аватар) в стиле X, только на десктопе.
- **Чего избегаем:** hover-карточки на мобиле, тяжёлых запросов без кэша, дублирования открытых карточек.
- **На чём строим:** существующий HoverCard (Radix), паттерн HubCardPopover, getProfileHeader (или будущий getProfilePreview), useRealm, useMediaQuery(MOBILE_BREAKPOINT), follow API и дизайн-система проекта.

Этот документ можно использовать как спецификацию перед написанием кода и код-ревью.
