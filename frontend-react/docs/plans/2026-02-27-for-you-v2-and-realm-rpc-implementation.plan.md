# For You v2 & Realm RPC Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:**  
Расширить глобальную ленту For You до статей, постов и дискуссий с умеренной персонализацией и при этом аккуратно мигрировать realm‑RPC от неявного `COALESCE(p_realm_id, it_id)` к явным параметрам `p_realm_id` / `p_all_realms`.

**Architecture:**  
Один агрегирующий RPC `for_you_feed` (или аналог) в PostgreSQL/Supabase, который через `UNION ALL` собирает статьи, посты и дискуссии, считает `score_final` на основе свежести, популярности и персональных сигналов, и возвращает унифицированные элементы ленты с `realm_id` и типом. Фронтенд вызывает этот RPC через новый API‑метод (`getForYouFeed`), а страница `/for-you` рендерит общий список с типизованными карточками и бейджом реалма. Параллельно в существующих `search_*` RPC добавляем `p_all_realms` и постепенно избавляемся от `COALESCE(p_realm_id, it_id)` в пользу явной логики фильтрации по реалму.

**Tech Stack:**  
Supabase (PostgreSQL + RPC), TypeScript, React 18, TanStack Query, существующий API‑слой (`src/api`), хуки realm‑контекста, Vite.

---

## Task 1: Подготовка и анализ существующих RPC

**Files:**
- Read: `supabase-migrations/` (или актуальный каталог миграций Supabase в репо)
- Read: существующие RPC‑функции:
  - `search_articles`, `search_posts`, `search_discussions`
  - любые другие RPC, где фигурирует `realm_id` и/или `COALESCE(p_realm_id, ...)`
- Read: дизайн‑док  
  `frontend-react/docs/plans/2026-02-27-for-you-v2-and-realm-rpc-migration.md`

**Step 1: Найти и зафиксировать все RPC, связанные с realm_id**
- Пройтись по sql‑миграциям/функциям и выписать:
  - сигнатуры `search_articles`, `search_posts`, `search_discussions` (все параметры, типы);
  - места, где есть `COALESCE(p_realm_id, ...)` или любые дефолты для realm.
- Зафиксировать это как комментарий в миграции или в отдельном `.md` рядом с миграцией (необязательный, только для удобства).

**Step 2: Сверить фронтенд‑вызовы**
- Используя поиск по коду (`search_articles`, `search_posts`, `search_discussions` и соответствующие API‑обёртки), убедиться, что:
  - все realm‑scoped экраны (маршруты `/:realm/...`) передают `realmId` в API;
  - For You v1 и глобальный поиск явно используют `allRealms`/`searchAllRealms` и не зависят от дефолта IT.

**Step 3: Уточнить место для нового RPC**
- Решить, где физически разместить `for_you_feed`:
  - либо отдельная миграция в уже существующей структуре Supabase;
  - либо правка в файле с RPC search_* (если у тебя общий файл миграций).

---

## Task 2: SQL‑миграция — p_all_realms для search_posts / search_discussions

**Files:**
- Add: новая миграция в папке миграций Supabase, например:  
  `supabase-migrations/20260227_for_you_v2_add_p_all_realms.sql`
- Update внутри этой миграции: функции:
  - `search_posts`
  - `search_discussions`

**Step 1: Расширить сигнатуры функций**
- Для `search_posts`:
  - добавить параметр `p_all_realms boolean default false`.
- Для `search_discussions`:
  - если `p_all_realms` уже есть — сверить поведение;
  - если нет — добавить аналогично.

**Step 2: Обновить WHERE‑условия по realm**
- Внутри каждой функции заменить:
  - старую логику `COALESCE(p_realm_id, it_id)` / “дефолт IT” на:
    - `WHEN p_all_realms THEN TRUE` (без фильтра по `realm_id`);
    - `ELSE table.realm_id = p_realm_id` (при явном `p_realm_id`).
- Для функций, где глобальный режим не нужен (чисто realm‑scoped сценарий), можно оставить только требование `p_realm_id IS NOT NULL` и фильтр `table.realm_id = p_realm_id`.

**Step 3: Добавить базовую защиту**
- Внутри функций:
  - если `p_realm_id IS NULL AND p_all_realms = false`, возвращать пустой результат или бросать осмысленную ошибку (в зависимости от того, как вызываются эти RPC сейчас).

**Step 4: Прогнать миграцию локально**
- С помощью Supabase CLI или скрипта миграций:
  - применить миграцию на локальной БД;
  - проверить, что существующие вызовы `search_posts`/`search_discussions` в dev‑окружении продолжают работать.

---

## Task 3: SQL‑миграция — агрегирующий RPC for_you_feed

**Files:**
- Add: миграция, например:  
  `supabase-migrations/20260227_for_you_v2_for_you_feed.sql`

**Step 1: Спроектировать сигнатуру RPC**
- В миграции объявить (или обновить, если функция уже будет существовать):
  - `for_you_feed(p_user_id uuid, p_limit int, p_offset int, p_all_realms boolean default true)`
  - дополнительно (если нужно): фильтры по типам (`p_include_articles`, `p_include_posts`, `p_include_discussions`), но в первой версии можно зашить включение всех трёх типов.

**Step 2: Реализовать подзапросы для статей, постов и дискуссий**
- Для каждой сущности (`articles`, `posts`, `discussions`):
  - выбрать:
    - `id`, `realm_id`, `author_id`, `created_at`, нужные поля для title/snippet/preview;
    - агрегировать лайки/комменты/просмотры (через LEFT JOIN с соответствующими таблицами);
    - рассчитать `score_recency` по формуле из дизайн‑дока;
    - рассчитать `score_popularity` как сглаженную функцию от лайков/комментов/просмотров;
    - рассчитать персональный компонент `score_personal`:
      - через JOIN с таблицами подписок на хабы/авторов и пользовательской активности (`p_user_id`).
  - привести все три подзапроса к единой структуре с дополнительным полем `content_type` (`'article'`, `'post'`, `'discussion'`).

**Step 3: Собрать UNION ALL и итоговый скоринг**
- Объединить подзапросы:
  - через `UNION ALL`;
  - во внешнем SELECT:
    - посчитать `score_final = w_recency * score_recency + w_pop * score_popularity + w_pers * score_personal`;
    - отсортировать по `score_final DESC, created_at DESC`;
    - применить `LIMIT p_limit OFFSET p_offset`.

**Step 4: Добавить индексы (если нужно)**
- В этой же миграции (или отдельной) добавить индексы для производительности:
  - `ON articles(realm_id, created_at)`, `ON posts(realm_id, created_at)`, `ON discussions(realm_id, created_at)` (если ещё нет);
  - дополнительные индексы на таблицы лайков/просмотров для ускорения JOIN‑ов.

**Step 5: Минимальное тестирование RPC**
- Через Supabase SQL‑консоль или psql:
  - выполнить `select * from for_you_feed(null, 20, 0, true);` (для неавторизованного пользователя);
  - выполнить `select * from for_you_feed('<test-user-id>', 20, 0, true);` и убедиться, что функция отрабатывает и возвращает согласованный формат.

---

## Task 4: API‑слой в фронтенде — getForYouFeed

**Files:**
- Add/Update: `frontend-react/src/api/forYou.ts` (новый API‑модуль для For You)
- Possibly Update: `frontend-react/src/types/feed.ts` (новый тип `ForYouItem`)

**Step 1: Ввести типы данных**
- Создать типы:
  - `ForYouItemType = 'article' | 'post' | 'discussion'`;
  - `ForYouItem` с полями:
    - `id`, `type`, `realmId`, `authorId`, `createdAt`;
    - контентные поля для UI (title/snippet/preview);
    - по необходимости — `scoreFinal` (для дебага).

**Step 2: Реализовать функцию getForYouFeed**
- Вызов supabase.rpc:
  - `supabase.rpc('for_you_feed', { p_user_id: userId ?? null, p_limit, p_offset, p_all_realms: true })`;
  - трансформировать ответ в массив `ForYouItem[]`.
- Учитывать:
  - `p_user_id` может быть `null` (неавторизованный пользователь) — RPC должен обрабатывать это и просто не добавлять персональный компонент;
  - обрабатывать ошибки Supabase через общий `getHttpStatus`/логгер.

**Step 3: Экспортировать и задокументировать API**
- Задокументировать в JSDoc/комментарии назначение функции и формат параметров:
  - `page`/`pageSize` (или `limit`/`offset`);
  - опциональные фильтры (на будущее).

---

## Task 5: Обновление ForYouPage под For You v2

**Files:**
- Update: `frontend-react/src/pages/ForYouPage.tsx`
- Possibly Update: `frontend-react/src/components/ArticleCard.tsx` (если нужно расширить для других типов или вынести общий FeedCard)
- Add: новые компоненты для карточек:
  - `frontend-react/src/components/feed/ForYouArticleCard.tsx`
  - `frontend-react/src/components/feed/ForYouPostCard.tsx`
  - `frontend-react/src/components/feed/ForYouDiscussionCard.tsx`

**Step 1: Перевести страницу ForYouPage на getForYouFeed**
- В `useQuery` заменить вызов `getArticles({ allRealms: true, ... })` на `getForYouFeed({ page, pageSize })`.
- Query key адаптировать:
  - например, `['for-you', page]`, чтобы не смешивать с realm‑specific ключами.

**Step 2: Унифицированный рендер разных типов**
- Добавить небольшой слой:
  - `renderItem(item: ForYouItem)`:
    - `type === 'article'` → `ForYouArticleCard` (можно переиспользовать `ArticleCard` с адаптацией пропов);
    - `type === 'post'` → `ForYouPostCard`;
    - `type === 'discussion'` → `ForYouDiscussionCard`.
- Все карточки должны:
  - показывать бейдж реалма (уже делаешь через `realmId → slug → t('realms.slug')`);
  - строить ссылки в формате `/${realmSlug}/community/...` по типу.

**Step 3: Сохранить UX For You v1**
- Сохранить:
  - заголовок/описание страницы и локали `forYou.title`/`forYou.description`;
  - поведение для неавторизованного пользователя (просто менее персонализированная лента).

---

## Task 6: Пошаговая миграция от COALESCE в realm‑RPC

**Files:**
- Update (SQL): те же миграции, где определены:
  - `search_articles`
  - `search_posts`
  - `search_discussions`
  - другие RPC с `realm_id` и `COALESCE(...)`

**Step 1: Логгирование проблемных вызовов (опционально)**
- Внутри функций (в переходной миграции):
  - при `p_realm_id IS NULL AND p_all_realms = false`:
    - либо писать в отдельную лог‑таблицу, либо использовать `RAISE NOTICE`/`RAISE WARNING`.

**Step 2: Удаление COALESCE в search_* после проверки фронта**
- После того как убедились, что фронт везде передаёт корректный `realmId` или `p_all_realms = true`:
  - удалить `COALESCE(p_realm_id, it_id)` и заменить логику выбора realm на:
    - либо строгий `table.realm_id = p_realm_id`;
    - либо вариант с `p_all_realms` (см. Task 2).

**Step 3: Обновление других RPC**
- По такому же паттерну пройтись по:
  - `list_*` RPC в админке и любых вспомогательных функциях, где сейчас есть дефолт IT;
  - заменить `COALESCE` на явно управляемые параметры и/или `p_all_realms`.

**Step 4: Проверка на реальном dev‑окружении**
- Пройти вручную:
  - статьи/посты/дискуссии в разных реалмах;
  - админку с фильтрами по реалму;
  - глобальную For You и глобальный поиск.

---

## Task 7: Минимальные тесты и валидация

**Files:**
- Update/Add: тесты (если уже используешь Vitest/интеграционные тесты для API):
  - `frontend-react/src/api/__tests__/forYou.test.ts`
  - при необходимости — простые smoke‑тесты RPC (через mock Supabase client)

**Step 1: API‑тесты для getForYouFeed**
- Добавить тесты, которые:
  - мокают `supabase.rpc('for_you_feed', ...)`;
  - проверяют корректную сборку параметров и маппинг ответа в `ForYouItem[]`.

**Step 2: Ручная проверка For You v2**
- В dev‑окружении:
  - наполнить базу тестовыми статьями/постами/дискуссиями в разных реалмах;
  - зайти под анонимом и под тестовым пользователем:
    - убедиться, что лента содержит три типа элементов;
    - проверить бейджи реалма и переходы на `/:realm/...` маршруты;
    - убедиться, что заметно влияет активность (лайки/подписки), даже если пока без сложной аналитики.

**Step 3: Обратная совместимость**
- Убедиться, что:
  - старые экранчики (realm‑scoped ленты, поиск, админка) продолжают работать после миграций;
  - For You v1 не ломается в процессе, пока v2 находится в разработке (при необходимости временно оставить v1 код и переключатель на уровне флага).

---

## Execution Notes

- Реализация должна идти итеративно: сначала миграции `p_all_realms`, затем `for_you_feed`, потом фронтенд, и только после этого агрессивно убирать `COALESCE`.
- Важно внимательно следить за производительностью RPC (анализировать план выполнения и, при необходимости, добавлять индексы / ограничивать временное окно контента).

