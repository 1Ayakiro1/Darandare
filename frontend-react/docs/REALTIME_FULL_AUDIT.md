# Глубокий аудит Realtime и идентификаторов пользователя (UUID vs numeric id)

**Дата:** 2025-02-27  
**Задача:** Изучить все механики сайта, связанные с Realtime и с идентификаторами пользователя при обращении к Supabase/БД; выявить те же проблемы, что были в уведомлениях (numeric `user.id` вместо UUID); без изменений кода — только анализ.  
**Источники:** код проекта, документация Supabase Realtime, best practices, миграции БД.

---

## 1. Резюме

- **Realtime на сайте используется в двух сценариях:** (1) Postgres Changes по таблице `notifications`; (2) Broadcast для «session guard» (отзыв сессий с других устройств).
- **Корневая причина сбоя уведомлений:** в подписке Realtime использовался **числовой** `user.id` из authStore (тип `User.id: number`), тогда как в БД колонка `notifications.user_id` имеет тип **UUID**. Realtime передаёт фильтр в Postgres; при значении `user_id=eq.843586430` возникала ошибка `invalid input syntax for type uuid: "843586430"`, подписка падала, клиент получал обновления только через polling/refetch.
- **Исправление (уже внедрено):** в `useNotificationRealtime` для канала и фильтра используется `user.uuid` (с fallback на `user.id` только если это строка). Session guard изначально использовал UUID из JWT (`payload.sub`), поэтому там проблемы не было.
- **REST/RPC слой:** в `src/api/*` текущий пользователь для запросов к Supabase берётся через `supabase.auth.getSession()` или `supabase.auth.getUser()`. В обоих случаях `user.id` — это **UUID** (auth.users.id). Риска подставить numeric id в REST-запросы из api-модулей нет.
- **Риск только там, где в контекст Supabase/Realtime попадает объект `User` из authStore:** единственным таким местом был хук уведомлений; после правки других мест с той же ошибкой не выявлено.

---

## 2. Все точки использования Realtime в проекте

### 2.1 Список и назначение

| Место | Тип Realtime | Назначение | Источник идентификатора пользователя |
|-------|----------------|-----------|--------------------------------------|
| `useNotificationRealtime.ts` | Postgres Changes | Подписка на INSERT/UPDATE по `notifications` для текущего пользователя | **Было:** authStore `user.id` (number) → **Стало:** `user.uuid` (UUID). |
| `useSessionGuard.ts` | Broadcast | Канал `session-guard:${userId}` для приёма события отзыва сессии | JWT `payload.sub` (UUID из Supabase Auth). |
| `SessionsSettings.tsx` | Broadcast | Отправка события отзыва сессии в канал `session-guard:${userId}` | JWT `jwt.sub` (UUID). |
| Edge function `admin-panel/index.ts` | Broadcast | При бане пользователя отправка `session-revoked` в канал `session-guard:${userId}` | Параметр `userId` из API (UUID пользователя, которого банят). |

### 2.2 Детали по каждому месту

**useNotificationRealtime**  
- Канал: `notifications:${userId}`.  
- Подписка: два обработчика `postgres_changes` (INSERT и UPDATE) по таблице `notifications` с фильтром `user_id=eq.${userId}`.  
- Для работы подписки в БД нужен UUID: колонка `notifications.user_id` имеет тип UUID, RLS и фильтр Realtime опираются на него. Раньше в фильтр подставлялся numeric id → ошибка в Realtime и отказ подписки. После перехода на `user.uuid` подписка должна работать без ошибок типа `invalid_text_representation`.

**useSessionGuard**  
- Канал: `session-guard:${userId}`.  
- `userId` берётся из JWT: `const payload = JSON.parse(atob(session.access_token.split('.')[1])); const userId: string = payload.sub`. В Supabase Auth `sub` — это UUID пользователя. Никакого authStore или типа `User` с numeric id здесь нет — корректно.

**SessionsSettings (broadcastRevocation)**  
- Тот же канал `session-guard:${userId}` для отправки broadcast.  
- `userId` из JWT: `const jwt = JSON.parse(...); const userId: string = jwt.sub` — UUID. Корректно.

**Admin edge function**  
- При бане вызывается `adminClient.channel(\`session-guard:${userId}\`)` и отправляется broadcast.  
- `userId` приходит в параметрах как идентификатор банимого пользователя (UUID из auth.users). Корректно.

Вывод: единственная точка, где в Realtime подставлялся неправильный тип идентификатора — подписка на уведомления; она исправлена. Остальные механики Realtime изначально используют UUID.

---

## 3. Двойная модель пользователя в приложении

В проекте есть два представления «текущего пользователя»:

1. **Supabase Auth user** (`session.user` / `getUser()`)  
   - `id` — строка, UUID (auth.users.id).  
   - Используется в JWT (`sub`), в RLS (`auth.uid()`), во всех колонках БД типа `user_id`, `author_id`, `owner_id` и т.д.

2. **App User (authStore)**  
   - Тип `User` из `@/types/user`: поле `id: number` (числовой хэш для отображения/кэша), опционально `uuid?: string` — реальный UUID из БД.  
   - Формируется в `getCurrentUser()` (api/auth): из профиля берётся `profile.id` (UUID), сохраняется в `user.uuid`, а в `user.id` записывается `uuidToNumber(profile.id)`.

Любой вызов к Supabase (REST, RPC, Realtime filter), который должен идентифицировать пользователя в БД, должен использовать **UUID**. Если в такой вызов попадает authStore `user.id` (number), возможны ошибки (как в Realtime) или неверное поведение.

---

## 4. Проверка REST/RPC: откуда берётся user

Во всех модулях в `src/api/*` текущий пользователь для запросов к Supabase получается так:

- Либо `const { data: { session } } = await supabase.auth.getSession()` и далее `session?.user` (например, notifications, sessions, adminPanel, subscription, admin).  
- Либо `const { data: { user } } = await supabase.auth.getUser()` (articles, bookmarks, channels, comments, collections, discussions, drafts, follow, gamification, hubs, posts, profile и т.д.).

В обоих случаях `user.id` — это **UUID** (auth.users.id). Поэтому все вызовы вида `.eq('user_id', user.id)`, `p_user_id: user.id` и т.п. в api-слое передают в БД корректный UUID. Отдельно стоит только хук Realtime, который не вызывает getSession/getUser внутри подписки, а опирается на authStore — там и была подстановка numeric id до исправления.

---

## 5. База данных: тип user_id и публикация Realtime

- В миграциях все колонки, связанные с пользователем (в т.ч. `notifications.user_id`, `profiles.id`, `channel_editors.user_id`, RPC-параметры `p_user_id` и т.д.), объявлены как **uuid** с ссылками на `auth.users(id)` или `profiles(id)`.  
- Таблица `notifications` добавлена в публикацию `supabase_realtime` (миграция 052); RLS и индексы по `user_id` настроены (031, 034).  
- Ограничение Realtime по документации: фильтр для postgres_changes передаётся в БД; тип значения должен совпадать с типом колонки (для UUID — строка UUID). Число или строка с числом приводят к ошибке `invalid input syntax for type uuid`.

---

## 6. Документация и практики Supabase Realtime

- **Postgres Changes:** нужны таблица в публикации `supabase_realtime`, RLS на таблице, корректный фильтр (в т.ч. тип значения). Рекомендация вызывать `supabase.realtime.setAuth(access_token)` до подписки и при смене токена — в проекте выполняется.  
- **Broadcast:** канал с именем, не равным `'realtime'`; для session guard используется один канал на пользователя по UUID — соответствует примерам.  
- **Authorization:** для Postgres Changes доступ контролируется RLS на самой таблице; для Broadcast/Presence при необходимости используется RLS на `realtime.messages` и опция `private: true`. В текущем коде session-guard канал не создаётся с `private: true`; при включении «Allow public access» в Realtime это допустимо для закрытого по имени канала (`session-guard:${uuid}`).  
- **Ограничения:** DELETE-события не фильтруются на стороне Realtime; в проекте на DELETE по уведомлениям не подписаны — решение осознанное. Масштабирование: каждый подписчик и каждое изменение проверяются по RLS; для таблицы уведомлений с фильтром по `user_id` нагрузка типичная.

---

## 7. Где ещё в коде встречается user.id / user?.id

Поиск по кодовой базе показывает множество использований `user.id` / `user?.id` в компонентах и страницах. Основные случаи:

- **Роутинг и отображение:** например, `/profile/${user.uuid || user.id}` — для URL профиля предпочтителен uuid; в админке списки пользователей используют свой контекст (админские сущности с id).  
- **Ключи кэша и запросов (queryKey):** например, `queryKeys.article(id, user?.id)`, `['bookmark', article?.id, user?.id]`. Здесь `user.id` используется как часть ключа кэша для инвалидации/разделения данных по пользователю; тип (number или string) на корректность запросов к Supabase не влияет, т.к. сами запросы в api выполняются через getUser()/getSession().  
- **Сравнения «текущий автор» и т.п.:** например, `author_id === user.id`, `existingComment.author_id !== user.id`. В БД и в ответах API автор хранится/возвращается как UUID; если в коде сравнивать с numeric `user.id`, сравнение может быть неверным. Это отдельный класс потенциальных багов (отображение «редактировать»/«удалить», принадлежность черновика и т.д.), не связанный напрямую с Realtime, но связанный с двойной моделью User.

Итог по Realtime и прямым вызовам Supabase: риск «numeric id вместо UUID» был только в `useNotificationRealtime`; остальные Realtime-механики и весь api-слой используют UUID. Дальнейшая унификация использования `user.uuid` в компонентах (URL, сравнения с author_id и т.д.) может быть вынесена в отдельный рефакторинг.

---

## 8. Итоговые выводы

1. **Realtime «наебнулся» только в одном месте:** подписка на уведомления использовала numeric `user.id` в фильтре postgres_changes; подписка падала с ошибкой типа uuid в БД. Исправление — использование `user.uuid` в `useNotificationRealtime`.  
2. **Остальные Realtime-механики (session guard на клиенте, в настройках сессий и в edge function)** изначально используют UUID (JWT sub или параметр API).  
3. **REST/RPC в src/api** везде получают пользователя через getSession()/getUser(), т.е. используют Auth UUID; дополнительных правок для Realtime там не требуется.  
4. **Двойная модель User (id number + uuid)** остаётся источником риска везде, где в логике, связанной с БД или Realtime, может подставляться authStore `user` вместо явного UUID. Систематически такие места имеет смысл проверять при любом новом функционале, связанном с user_id/author_id в Supabase.  
5. Текущая конфигурация (публикация, RLS, setAuth, обработка ошибок и fallback на polling) соответствует документации и best practices Supabase Realtime; костылей и временных решений в самом Realtime не выявлено.

---

*Документ подготовлен по результатам анализа кода, миграций и документации Supabase; код в проекте в рамках этого аудита не изменялся.*
