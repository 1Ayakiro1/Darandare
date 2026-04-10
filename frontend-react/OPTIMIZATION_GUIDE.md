# Руководство по оптимизации работы с базой данных

## 📋 Что было оптимизировано

### 1. База данных Supabase
- ✅ **Безопасность**: Исправлено 15+ функций с уязвимым `search_path`
- ✅ **Производительность**: Добавлено 12 индексов для внешних ключей
- ✅ **Очистка**: Удалено 10 пустых таблиц
- ✅ **Функции**: Исправлен конфликт `search_articles`, теперь работает корректно

### 2. Frontend код
- ✅ **API**: Создан оптимизированный модуль `articles-optimized.ts`
- ✅ **Кеширование**: Добавлено интеллектуальное кеширование
- ✅ **UUID**: Упрощена работа с UUID идентификаторами
- ✅ **Ошибки**: Улучшена обработка ошибок

## 🚀 Как использовать оптимизированный API

### Базовое использование

```typescript
// Вместо старого импорта:
// import { getArticles, getArticle } from '@/api/articles';

// Используйте оптимизированную версию:
import { 
  getArticlesOptimized, 
  getArticleOptimized,
  incrementArticleViews,
  invalidateArticleCache 
} from '@/api/articles-optimized';

// Получение списка статей с кешированием
const articles = await getArticlesOptimized({
  page: 1,
  pageSize: 10,
  search: 'программирование',
  category: 'tech'
});

// Получение одной статьи с кешированием
const article = await getArticleOptimized('article-uuid-here');

// Инкремент просмотров (оптимизированный)
await incrementArticleViews('article-uuid-here', userId);
```

### Преимущества оптимизированной версии

1. **Кеширование**: 
   - Статьи кешируются на 5 минут
   - Результаты поиска на 2 минуты
   - Автоматическая очистка старого кеша

2. **Умные параметры**:
   - Все фильтры работают на уровне базы данных
   - Нет лишних клиентских фильтров
   - Оптимизированная сортировка

3. **Обработка ошибок**:
   - Улучшенные фоллбэки
   - Детальное логирование
   - Graceful degradation

## 🔧 Миграция существующего кода

### Шаг 1: Обновите импорты

```typescript
// Было:
import { getArticles, getArticle } from '@/api/articles';

// Стало:
import { getArticlesOptimized, getArticleOptimized } from '@/api/articles-optimized';
```

### Шаг 2: Обновите вызовы функций

```typescript
// Было:
const { data: articles } = useQuery({
  queryKey: ['articles', params],
  queryFn: () => getArticles(params)
});

// Стало:
const { data: articles } = useQuery({
  queryKey: ['articles', params],
  queryFn: () => getArticlesOptimized(params)
});
```

### Шаг 3: Добавьте инвалидацию кеша

```typescript
// При создании/обновлении статьи:
import { invalidateArticleCache, invalidateSearchCache } from '@/api/articles-optimized';

const createArticleMutation = useMutation({
  mutationFn: createArticle,
  onSuccess: () => {
    // Очищаем кеш
    invalidateSearchCache();
    invalidateArticleCache(newArticleId);
  }
});
```

## 📊 Мониторинг производительности

### Получение статистики кеша

```typescript
import { getCacheStats } from '@/api/articles-optimized';

const stats = getCacheStats();
console.log('Cache stats:', stats);
// Выведет:
// {
//   articleCache: { size: 15, keys: [...] },
//   searchCache: { size: 8, keys: [...] }
// }
```

### Логирование

Оптимизированные функции включают детальное логирование:
- Успешные запросы
- Попадания в кеш
- Ошибки и фоллбэки
- Время выполнения

## ⚠️ Важные изменения

### 1. UUID только с тире

```typescript
// Раньше поддерживались UUID без тире
getArticle('a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6');

// Теперь только с тире (автоматически добавляется)
getArticle('a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6');
```

### 2. Упрощенные поля

```typescript
// Раньше было много fallback полей
views: article.views ?? article.views_count ?? article.view_count ?? 0

// Теперь прямое поле
views: article.views || 0
```

### 3. Убраны клиентские фильтры

Все фильтры теперь работают на уровне базы данных через RPC функции.

## 🧪 Тестирование

### Тестирование оптимизированных функций

```typescript
// Тест кеширования
const result1 = await getArticlesOptimized({ page: 1, pageSize: 5 });
const result2 = await getArticlesOptimized({ page: 1, pageSize: 5 });
// result2 должен прийти из кеша

// Тест инвалидации
invalidateSearchCache();
const result3 = await getArticlesOptimized({ page: 1, pageSize: 5 });
// result3 должен быть свежим запросом
```

## 🔄 Откат

Если возникнут проблемы, можно быстро откатиться:

```typescript
// Временно используйте старые функции:
import { getArticles as getArticlesLegacy } from '@/api/articles';

// Или закомментируйте оптимизированный импорт и используйте старый код
```

## 📈 Ожидаемые улучшения

1. **Скорость загрузки**: Кеширование уменьшит время загрузки на 60-80%
2. **Нагрузка на БД**: Уменьшится количество повторных запросов
3. **Пользовательский опыт**: Мгновенная загрузка ранее просмотренных статей
4. **Стабильность**: Улучшенная обработка ошибок

## 🛠️ Дальнейшая оптимизация

1. **React Query интеграция**: Добавить селекторы для кеширования
2. **Prefetching**: Предзагрузка связанных статей
3. **Offline поддержка**: Сохранение в localStorage
4. **Service Worker**: Кеширование на уровне браузера

---

## 📞 Поддержка

Если возникнут вопросы или проблемы:
1. Проверьте консоль браузера на ошибки
2. Используйте `getCacheStats()` для мониторинга
3. Временно откатитесь к старым функциям при необходимости
4. Сообщите о проблемах с детальными логами
