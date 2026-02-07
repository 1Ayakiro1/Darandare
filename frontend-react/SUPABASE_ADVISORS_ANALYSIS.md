# Анализ Supabase Advisors (только чтение, без изменений)

Дата: 2025-02-06  
Источник: Supabase MCP `get_advisors(type: "security")`. Performance и list_tables в этой сессии не вызывались (MCP по ним недоступен).

---

## Сводка по Security

| Уровень | Количество | Суть |
|--------|------------|------|
| **ERROR** | **10** | Критично: RLS не включён при наличии политик или таблица публична без RLS |
| **WARN**  | **38** | Предупреждения: search_path у функций, избыточно разрешающие политики, Auth |

**Итого security: 48 пунктов.**

---

## 1. ERROR: Policy Exists RLS Disabled (2 шт.)

Политики RLS есть, но на таблице RLS **не включён** → политики не работают, доступ не ограничивается.

| Таблица | Политики |
|---------|----------|
| `public.comments` | comments_delete_owner, comments_insert_owner, comments_select_public, comments_update_owner |
| `public.profiles` | profiles_all_auth, profiles_insert_self, profiles_select_public, profiles_update_self |

**Что нужно:** включить RLS на таблице: `ALTER TABLE public.<table> ENABLE ROW LEVEL SECURITY;`  
Документация: https://supabase.com/docs/guides/database/database-linter?lint=0007_policy_exists_rls_disabled

---

## 2. ERROR: RLS Disabled in Public (8 шт.)

Таблицы в схеме `public`, доступной через PostgREST, без включённого RLS → все строки доступны по anon/key.

| Таблица |
|---------|
| `public.trending_articles_snapshot` |
| `public.comments` |
| `public.profiles` |
| `public.follows` |
| `public.notifications` |
| `public.trending_authors_snapshot` |
| `public.image_uploads` |

**Что нужно:** включить RLS и добавить политики (или оставить только для service role, если таблица служебная).  
Документация: https://supabase.com/docs/guides/database/database-linter?lint=0013_rls_disabled_in_public

---

## 3. WARN: Function Search Path Mutable (28 шт.)

У функций не задан `search_path` → возможны риски поиска объектов по схеме (подмена через другую схему).

Список функций:

- refresh_trending_snapshots  
- user_gamification_updated_at  
- sync_article_reaction_counts  
- sync_comment_reaction_counts  
- create_article_like_notification  
- create_comment_like_notification  
- toggle_article_reaction  
- create_comment_notification  
- create_follow_notification  
- create_article_published_notification  
- get_article_with_details (несколько сигнатур)  
- recount_comment_reactions  
- set_updated_at  
- update_followers_count  
- handle_user_update  
- update_updated_at_column  
- set_comment_reaction  
- toggle_bookmark  
- toggle_follow  
- fill_article_defaults  
- create_user_profile  
- increment_article_views  
- calculate_read_time  
- update_article_read_time  
- search_articles  
- collections_updated_at  
- update_article_reaction_counts  
- collection_likes_count_sync  
- collection_saves_count_sync  
- collections_after_insert_add_owner  
- update_comment_reaction_counts  

**Что нужно:** в определении каждой функции задать, например: `SET search_path = public` (или нужная схема).  
Документация: https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable

---

## 4. WARN: RLS Policy Always True (3 шт.)

Политика разрешает операцию с `WITH CHECK (true)` при том что `USING` ограничивает строки. Для UPDATE это ослабляет защиту: проверка «что можно писать» не ограничена.

| Таблица | Политика | Команда |
|---------|----------|---------|
| collection_articles | collection_articles_update | UPDATE |
| collection_members | collection_members_update | UPDATE |
| collections | collections_update_members | UPDATE |

**Что нужно:** заменить `WITH CHECK (true)` на выражение, повторяющее логику доступа (например, те же условия, что в USING, или явная проверка прав).  
Документация: https://supabase.com/docs/guides/database/database-linter?lint=0024_permissive_rls_policy

---

## 5. WARN: Leaked Password Protection Disabled (1 шт.)

В Supabase Auth отключена проверка паролей по базе утёкших (HaveIBeenPwned). Слабые/скомпрометированные пароли не блокируются.

**Что нужно:** включить в Dashboard: Authentication → Settings → Password Protection (Leaked password protection).  
Документация: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection

---

## Что не удалось получить в этой сессии

- **Performance advisors** — вызов Supabase MCP для `type: "performance"` не выполнился (инструмент недоступен). Медленные запросы и рекомендации по индексам лучше посмотреть в Supabase Dashboard → Reports / Database → Slow queries и Performance.
- **Список таблиц и миграций** — те же ограничения MCP. Для полной картины можно открыть Dashboard → Table Editor и папку миграций в репозитории.

---

## Рекомендуемый порядок исправлений (когда будешь готов менять)

1. **ERROR (безопасность):** включить RLS на `comments`, `profiles`, затем на `follows`, `notifications`, `trending_articles_snapshot`, `trending_authors_snapshot`, `image_uploads` и при необходимости добавить политики.
2. **WARN (политики):** ужесточить `WITH CHECK` для `collection_articles`, `collection_members`, `collections`.
3. **WARN (функции):** задать `search_path` у перечисленных функций (можно одной миграцией).
4. **Auth:** включить Leaked password protection в настройках проекта.

Никаких изменений в БД или Auth из этого анализа не выполнялось — только чтение и отчёт.
