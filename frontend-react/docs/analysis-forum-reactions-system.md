# Анализ системы реакций на Форуме (Discussions)

**Дата:** 2026-03-03  
**Задача:** Глубокий анализ системы реакций в разделе форума. Выявить причины, почему при постановке реакции «ничего не происходит» (в отличие от статей, где всё работает).  
**Ограничение:** Только анализ, без изменений кода.

---

## 1. Архитектура системы реакций

### 1.1 Где используются реакции

| Сущность | Компонент | API | Таблица БД | RPC |
|----------|-----------|-----|------------|-----|
| **Статьи** | ArticlePage, ArticleCard, ArticleCardSquare | `reactToArticle` | `article_reactions` | — (REST API) |
| **Комментарии к статьям** | CommentCard (ArticleComments) | `reactToComment` | `comment_reactions` | `toggle_comment_reaction` |
| **Посты** | PostCard, PostDetailPage | `reactToPostComment` | `post_comment_reactions` | — |
| **Темы обсуждений** | DiscussionDetailPage, DiscussionCard, DiscussionsPage | `reactToDiscussion` | `discussion_reactions` | `toggle_discussion_reaction` |
| **Ответы в обсуждениях** | CommentCard (ArticleComments, entityType=discussion) | `reactToReply` | `discussion_reply_reactions` | `toggle_discussion_reply_reaction` |

### 1.2 Единый UI-компонент

`ReactionBar` (`src/components/ReactionBar.tsx`) — единый компонент для всех сущностей. Получает:
- `userReaction`, `reactionCounts` — данные
- `onReact: (code: string) => void` — колбэк при выборе реакции

---

## 2. Критические баги и причины «ничего не происходит»

### 2.1 Silent failure при ошибке API (главная причина)

**Файл:** `DiscussionDetailPage.tsx`, строки 201–228

```tsx
const handleReactToDiscussion = async (code: string) => {
  if (!user || !id) return;
  try {
    const result = await reactToDiscussion(id, code);
    // ... обновление кеша
  } catch {
    // silently fail  ← ПРОБЛЕМА
  }
};
```

**Сравнение с ArticlePage:**
- Article: `reactMutation` с `onError` → `toast.error()`, откат оптимистичного обновления
- Discussion: `catch { }` — ошибка полностью игнорируется, пользователь не видит ни тоста, ни изменений

**Следствие:** Любая ошибка (сеть, RLS, RPC, невалидный код реакции) приводит к «ничего не происходит» без объяснения.

---

### 2.2 Отсутствие оптимистичного обновления

| Сущность | onMutate (оптимистично) | onSuccess | onError |
|----------|-------------------------|-----------|---------|
| **Article** | Да — мгновенное обновление UI | setQueryData | Toast + rollback |
| **Discussion** | Нет | setQueryData + setQueriesData | Ничего |

При медленной сети или задержке RPC пользователь не видит мгновенной реакции UI. В сочетании с silent failure создаётся впечатление полного отсутствия реакции.

---

### 2.3 Возможный формат ответа RPC (PostgREST)

**Функция:** `toggle_discussion_reaction` возвращает `RETURNS jsonb`:

```sql
RETURN jsonb_build_object(
  'reaction_counts', COALESCE(v_counts, '{}'),
  'user_reaction', v_user_reaction,
  'likes_count', ...,
  'dislikes_count', ...
);
```

PostgREST для scalar-функций возвращает сырое значение. Для `RETURNS jsonb` это должен быть объект. Однако в некоторых конфигурациях PostgREST/Supabase может возвращать массив с одним элементом. В таком случае:

```ts
const result = data as { reaction_counts?: ... };
// Если data = [{ reaction_counts: {...} }], то result.reaction_counts === undefined
return {
  reaction_counts: result?.reaction_counts ?? {},  // всегда {}
  ...
};
```

Реакция может успешно сохраняться в БД, но UI получает пустые данные и отображает «ничего не изменилось». **Требуется проверка** фактического формата ответа в Network tab.

---

### 2.4 Реакции на ответы (replies): только invalidate, без setQueryData

**Файл:** `ArticleComments.tsx`, `reactCommentMutation.onSuccess` (строки 407–428)

```tsx
onSuccess: (updatedComment) => {
  if ((isArticle || isPost) && updatedComment) {
    queryClient.setQueryData(queryKey, (old) => { /* обновление списка */ });
  }
  if (isDiscussion) queryClient.invalidateQueries({ queryKey });  // только refetch
},
```

Для `entityType === 'discussion'`:
- Не выполняется `setQueryData` с обновлённым комментарием
- Вызывается только `invalidateQueries` → refetch
- Пока refetch не завершится, UI не обновляется
- При ошибке refetch UI остаётся старым

**Сравнение:** Для статей и постов — прямое обновление кеша из `updatedComment`. Для обсуждений — зависимость от refetch.

---

## 3. Несогласованность реализации

### 3.1 Разные подходы к API

| Сущность | Подход | Детали |
|----------|--------|--------|
| **Статьи** | REST (insert/delete/upsert) | Прямая работа с `article_reactions`, затем `getArticle()` |
| **Обсуждения** | RPC | `toggle_discussion_reaction` — атомарный toggle в БД |
| **Ответы** | RPC | `toggle_discussion_reply_reaction` |

RPC даёт атомарность, но усложняет отладку и может отличаться форматом ответа. REST для статей проще и предсказуемее.

### 3.2 Обработка ошибок

| Место | При ошибке |
|-------|------------|
| ArticlePage | Toast, rollback |
| ArticleComments (article/post) | Toast `article.reactionError` |
| ArticleComments (discussion) | Toast `article.reactionError` |
| DiscussionDetailPage | Ничего |
| DiscussionsPage (карточки в списке) | `catch { // ignore }` — silent |

---

## 4. Безопасность и RLS

### 4.1 discussion_reactions

- **RLS:** SELECT — все, INSERT/UPDATE/DELETE — только свои (`auth.uid() = user_id`)
- **RPC:** `SECURITY DEFINER` — выполняется от владельца функции, RLS на таблицах внутри RPC не применяется к вызову
- **CHECK:** Нет ограничения на `reaction` (в отличие от старого `post_comment_reactions` с `CHECK (reaction IN ('like','dislike'))`)

### 4.2 Валидация кода реакции

- **БД:** Любая строка в `reaction` (text)
- **Фронт:** Коды берутся из `reaction_types` (scope=global)
- **Риск:** Прямой вызов API с произвольным кодом — возможен, но не критичен (лишние записи в БД)

---

## 5. Производительность

### 5.1 Реакции на тему (discussion)

- Один RPC-вызов
- После успеха — `setQueryData` + `setQueriesData` по всем кешам `['discussions']`
- При большом числе активных запросов — обновление многих кешей

### 5.2 Реакции на ответы

- Один RPC
- `invalidateQueries` → полный refetch списка ответов
- N ответов → один refetch, но без оптимистичного обновления задержка заметна

---

## 6. Рекомендации по исправлению

### 6.1 Обязательные (P0)

1. **Убрать silent failure в DiscussionDetailPage**
   - В `catch` показывать `toast.error(t('article.reactionError'))` и логировать ошибку
   - Добавить `logger.error('[DiscussionDetailPage] reactToDiscussion failed', err)`

2. **Проверить формат ответа RPC**
   - В DevTools → Network проверить ответ `toggle_discussion_reaction`
   - Если приходит массив — использовать `Array.isArray(data) ? data[0] : data`

3. **Единообразная обработка ошибок**
   - В `DiscussionsPage.handleDiscussionReact` — добавить `catch` с toast
   - Во всех местах реакций — показывать toast при ошибке

### 6.2 Желательные (P1)

4. **Оптимистичное обновление для тем**
   - Добавить `useMutation` с `onMutate` по аналогии с ArticlePage
   - Мгновенно обновлять `user_reaction` и `reaction_counts` до ответа API

5. **Прямое обновление кеша для ответов**
   - В `ArticleComments` для `isDiscussion` использовать `setQueryData` с `updatedComment` вместо только `invalidateQueries`
   - Мутация уже возвращает `{ reaction_counts, user_reaction, likes_count, dislikes_count }` — этого достаточно для обновления

### 6.3 Дополнительно (P2)

6. **Rate limiting**
   - Защита от спама реакций (debounce или лимит запросов в единицу времени)

7. **Единый слой API**
   - Рассмотреть переход обсуждений на REST (как у статей) или унификацию формата ответов RPC

---

## 7. Чек-лист для отладки «ничего не происходит»

1. [ ] Открыть DevTools → Network, поставить реакцию на тему
2. [ ] Проверить, уходит ли запрос к `/rest/v1/rpc/toggle_discussion_reaction`
3. [ ] Проверить статус ответа (200 / 4xx / 5xx)
4. [ ] Проверить тело ответа — объект или массив, есть ли `reaction_counts`
5. [ ] Проверить Console на ошибки JavaScript
6. [ ] Проверить, авторизован ли пользователь (`user` не null)
7. [ ] Проверить, что `id` из `useParams` корректен (UUID темы)

---

## 8. Сводка

| Проблема | Критичность | Файл |
|---------|-------------|------|
| Silent failure при ошибке | P0 | DiscussionDetailPage.tsx |
| Возможный неверный разбор ответа RPC | P0 | api/discussions.ts |
| Нет оптимистичного обновления | P1 | DiscussionDetailPage.tsx |
| Только invalidate для ответов | P1 | ArticleComments.tsx |
| Несогласованная обработка ошибок | P1 | DiscussionsPage, DiscussionCard |

**Главная гипотеза:** Ошибка API (сеть, RPC, RLS) перехватывается и игнорируется. Пользователь не получает ни обновления UI, ни сообщения об ошибке.
