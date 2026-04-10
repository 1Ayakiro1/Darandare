# User Articles API Documentation

## Обзор

Новый оптимизированный API для получения статей пользователя, созданный с использованием Supabase MCP. Обеспечивает чистый, структурированный и производительный подход к работе со статьями.

## Архитектура

### База данных

#### RPC функции

1. **`get_user_articles(p_user_id, p_realm_id, p_limit, p_offset, p_include_drafts)`**
   - Возвращает статьи пользователя с полной информацией
   - Поддерживает пагинацию и фильтрацию по realm
   - Включает данные автора и реакцию пользователя

2. **`get_user_articles_stats(p_user_id, p_realm_id)`**
   - Возвращает статистику по статьям пользователя
   - Включает общее количество, просмотры, лайки, комментарии

#### Индексы

Создан оптимизированный индекс:
```sql
CREATE INDEX idx_articles_author_published_realm 
ON articles(author_id, published_at DESC, realm_id) 
WHERE published_at IS NOT NULL;
```

### Frontend

#### API слой (`/src/api/user-articles.ts`)

- **`getUserArticles()`** - Получение сырых данных от RPC
- **`getUserArticlesFormatted()`** - Преобразование в формат Article
- **`getUserArticlesStats()`** - Получение статистики
- **`getUserArticlesComplete()`** - Полный пакет (статьи + статистика)

#### React хуки (`/src/hooks/useUserArticles.ts`)

- **`useUserArticles()`** - Базовый хук для статей
- **`useUserArticlesFormatted()`** - Хук для форматированных статей
- **`useUserArticlesStats()`** - Хук для статистики
- **`useProfileArticles()`** - Хук для профиля (только опубликованные)
- **`useUserDrafts()`** - Хук для черновиков

## Использование

### Базовое использование

```typescript
import { useProfileArticles } from '@/hooks/useUserArticles'

function ProfileArticles({ userId }: { userId: string }) {
  const { data: articles, isLoading } = useProfileArticles(userId)
  
  if (isLoading) return <div>Загрузка...</div>
  
  return (
    <div>
      {articles?.map(article => (
        <ArticleCard key={article.id} article={article} />
      ))}
    </div>
  )
}
```

### Расширенные опции

```typescript
import { useUserArticlesFormatted } from '@/hooks/useUserArticles'

function UserArticlesWithFilters({ userId }: { userId: string }) {
  const { data: articles } = useUserArticlesFormatted(userId, {
    realmId: 'ff589a63-08cc-4bfc-a58f-035d9da3958f', // Фильтр по realm
    limit: 20,
    offset: 0,
    includeDrafts: true // Включить черновики
  })
  
  // ...
}
```

### Статистика

```typescript
import { useUserArticlesStats } from '@/hooks/useUserArticles'

function UserStats({ userId }: { userId: string }) {
  const { data: stats } = useUserArticlesStats(userId)
  
  return (
    <div>
      <div>Статей: {stats?.published_articles}</div>
      <div>Просмотров: {stats?.total_views}</div>
      <div>Лайков: {stats?.total_likes}</div>
    </div>
  )
}
```

## Производительность

### Результаты тестов

- **Время выполнения**: ~4мс для 10 статей
- **Индексы**: Оптимизированные индексы для быстрых запросов
- **Кэширование**: React Query с настраиваемым временем жизни

### Оптимизации

1. **Индексы в БД**: Скомпилированный индекс для фильтрации по автору и дате
2. **RPC функции**: Минимизация трафика между клиентом и сервером
3. **React Query**: Умное кэширование на клиенте
4. **Типизация**: Полная TypeScript поддержка

## Типы данных

### UserArticle

```typescript
interface UserArticle {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  preview_image: string | null
  tags: string[]
  difficulty: string | null
  likes_count: number
  dislikes_count: number
  views: number
  published_at: string | null
  created_at: string
  updated_at: string
  read_time_minutes: number | null
  category: string | null
  reaction_counts: Record<string, number>
  publication_type: string
  comments_count: number
  realm_id: string
  author_id: string
  author_username: string | null
  author_avatar_url: string | null
  author_tag: string | null
  user_reaction: string | null
}
```

### UserArticlesStats

```typescript
interface UserArticlesStats {
  total_articles: number
  published_articles: number
  draft_articles: number
  total_views: number
  total_likes: number
  total_dislikes: number
  total_comments: number
  total_reactions: Record<string, number>
}
```

## Миграция со старого API

### Замена getProfileArticles

**Старый код:**
```typescript
// profile.ts
export async function getProfileArticles(params: GetProfileListParams): Promise<Article[]> {
  // Сложный запрос с множеством JOIN
}
```

**Новый код:**
```typescript
// profile.ts
export async function getProfileArticles(params: GetProfileListParams): Promise<Article[]> {
  const { getUserArticlesFormatted } = await import('./user-articles');
  return getUserArticlesFormatted(params.userId, {
    realmId: params.realmId,
    limit: params.limit,
    offset: params.offset,
    includeDrafts: false
  });
}
```

## Преимущества нового подхода

1. **Производительность**: Оптимизированные запросы и индексы
2. **Чистота кода**: Разделение ответственности между слоями
3. **Типизация**: Полная TypeScript поддержка
4. **Гибкость**: Легко расширять и модифицировать
5. **Кэширование**: Встроенное кэширование через React Query
6. **Отладка**: Подробное логирование и обработка ошибок

## Будущие улучшения

1. **Real-time обновления**: WebSocket подписки на новые статьи
2. **Поиск и фильтрация**: Расширенные опции фильтрации
3. **Аналитика**: Более детальная статистика
4. **Batch операции**: Массовые операции со статьями
5. **Offline поддержка**: PWA кэширование статей
