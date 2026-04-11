# Frontend API Уведомлений

## Обзор

Документация по использованию обновленной системы уведомлений на фронтенде. Все функции теперь используют оптимизированные RPC функции на бэкенде.

## Основные функции

### `getNotifications(skip, take, options?)`

Получает уведомления для текущего пользователя с пагинацией и фильтрацией.

**Параметры:**
- `skip` (number, по умолчанию 0) - Пропускаемое количество записей
- `take` (number, по умолчанию 50) - Количество записей для получения
- `options` (GetNotificationsOptions, опционально):
  - `isRead` (boolean) - Фильтр по статусу прочтения
  - `type` (NotificationType) - Фильтр по типу уведомления

**Возвращает:** `Promise<Notification[]>`

**Пример:**
```typescript
// Получить первые 20 непрочитанных уведомлений
const notifications = await getNotifications(0, 20, { isRead: false });

// Получить уведомления определенного типа
const comments = await getNotifications(0, 50, { type: 'comment' });
```

### `getUnreadCount()`

Получает общее количество непрочитанных уведомлений.

**Возвращает:** `Promise<number>`

**Пример:**
```typescript
const unreadCount = await getUnreadCount();
console.log(`Непрочитанных: ${unreadCount}`);
```

### `getUnreadCountByType()`

Получает количество непрочитанных уведомлений по типам.

**Возвращает:** `Promise<{ type: NotificationType; count: number }[]>`

**Пример:**
```typescript
const countsByType = await getUnreadCountByType();
countsByType.forEach(({ type, count }) => {
  console.log(`${type}: ${count}`);
});
```

### `markAsRead(notificationId)`

Отмечает конкретное уведомление как прочитанное.

**Параметры:**
- `notificationId` (string) - ID уведомления

**Возвращает:** `Promise<{ id: string; isRead: boolean; readAt: string }>`

**Пример:**
```typescript
await markAsRead('notification-uuid');
```

### `markAllAsRead()`

Отмечает все уведомления пользователя как прочитанные.

**Возвращает:** `Promise<void>`

**Пример:**
```typescript
await markAllAsRead();
```

## Расширенные функции

### `getNotificationsFiltered(skip, take, filters)`

Получает уведомления с расширенными фильтрами.

**Параметры:**
- `skip` (number, по умолчанию 0) - Пропускаемое количество записей
- `take` (number, по умолчанию 50) - Количество записей для получения
- `filters` (NotificationFilters):
  - `types` (NotificationType[]) - Фильтр по нескольким типам
  - `dateFrom` (string) - Начальная дата (ISO)
  - `dateTo` (string) - Конечная дата (ISO)
  - `unreadOnly` (boolean) - Только непрочитанные

**Пример:**
```typescript
const filtered = await getNotificationsFiltered(0, 20, {
  types: ['comment', 'article_like'],
  dateFrom: '2024-01-01T00:00:00Z',
  unreadOnly: true
});
```

### `bulkNotificationOperations(operation, notificationIds)`

Выполняет массовые операции с уведомлениями.

**Параметры:**
- `operation` ('mark_read' | 'mark_unread' | 'delete') - Тип операции
- `notificationIds` (string[]) - Массив ID уведомлений

**Возвращает:** `Promise<number>` - Количество обработанных уведомлений

**Пример:**
```typescript
const count = await bulkNotificationOperations('mark_read', [
  'notif1', 'notif2', 'notif3'
]);
console.log(`Отмечено прочитанными: ${count}`);
```

### `getRecentNotifications(limit?)`

Получает последние уведомления (для виджетов).

**Параметры:**
- `limit` (number, по умолчанию 8) - Количество уведомлений

**Пример:**
```typescript
const recent = await getRecentNotifications(5);
```

## Типы уведомлений

```typescript
type NotificationType = 
  | 'article_like'
  | 'comment'
  | 'comment_reply'
  | 'comment_like'
  | 'follow'
  | 'blog_new_post'
  | 'article_added_to_collection'
  | 'system_announcement'
  | 'discussion_reply';
```

## Структура уведомления

```typescript
interface Notification {
  id: string;
  type: NotificationType;
  realmId: string | null;
  realmSlug: RealmSlug | null;
  actor: {
    id: string;
    username: string;
    avatar?: string;
  };
  article?: {
    id: string;
    title: string;
  };
  comment?: {
    id: string;
    text: string;
  };
  post: undefined; // Удалено в новой системе
  isRead: boolean;
  readAt?: string;
  metadata?: any;
  createdAt: string;
}
```

## Настройки уведомлений

### `getNotificationPreferences()`

Получает настройки уведомлений пользователя.

**Возвращает:** `Promise<NotificationPreferences>`

```typescript
interface NotificationPreferences {
  push_comments: boolean;
  push_reactions: boolean;
  push_add_to_collection: boolean;
}
```

### `updateNotificationPreferences(prefs)`

Обновляет настройки уведомлений.

**Параметры:**
- `prefs` (Partial<NotificationPreferences>) - Частичные настройки

**Пример:**
```typescript
await updateNotificationPreferences({
  push_comments: false,
  push_reactions: true
});
```

## React Query интеграция

### Ключи запросов

```typescript
import { queryKeys } from '@/lib/queryConstants';

// Основные запросы
queryKeys.notifications.list(skip, take, options)
queryKeys.notifications.unreadCount()
queryKeys.notifications.recent(limit)

// Расширенные запросы
queryKeys.notifications.filtered(skip, take, filters)
queryKeys.notifications.unreadCountByType()
```

### Пример использования в компоненте

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getNotifications, markAsRead, markAllAsRead } from '@/api/notifications';

function NotificationsComponent() {
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', 'list', 0, 20, { isRead: false }],
    queryFn: () => getNotifications(0, 20, { isRead: false }),
    staleTime: 30 * 1000, // 30 секунд
  });

  const markAsReadMutation = useMutation({
    mutationFn: markAsRead,
    onSuccess: () => {
      // Обновляем связанные запросы
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const handleMarkAsRead = (notificationId: string) => {
    markAsReadMutation.mutate(notificationId);
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  return (
    // JSX компонента
  );
}
```

## Оптимизации

### Кэширование

- Уведомления кэшируются на 30 секунд (`staleTime`)
- Данные хранятся в кэше 5 минут (`gcTime`)
- Непрочитанные счета кэшируются отдельно

### Индексация

Бэкенд использует оптимизированные индексы:
- `idx_notifications_user_created` - быстрая сортировка по дате
- `idx_notifications_user_unread` - фильтрация непрочитанных
- `idx_notifications_type` - фильтрация по типу

### Пагинация

Используйте offset-based пагинацию:
```typescript
// Первая страница
const page1 = await getNotifications(0, 20);

// Вторая страница
const page2 = await getNotifications(20, 20);

// Третья страница
const page3 = await getNotifications(40, 20);
```

## Миграция со старого API

### Что изменилось:

1. **Удалено поле `post`** - больше не поддерживается
2. **Оптимизированные запросы** - использование RPC функций
3. **Новые поля** - `actor_username`, `article_title` и т.д.
4. **Расширенная фильтрация** - новые функции для сложных фильтров

### Обновление кода:

**Старый код:**
```typescript
// Раньше использовались прямые запросы к Supabase
const { data } = await supabase
  .from('notifications')
  .select('*, actor:profiles(*)')
  .eq('user_id', userId);
```

**Новый код:**
```typescript
// Теперь используем оптимизированные RPC функции
const data = await getNotifications(0, 50);
```

## Обработка ошибок

Все функции выбрасывают ошибки при проблемах:

```typescript
try {
  const notifications = await getNotifications();
} catch (error) {
  console.error('Ошибка загрузки уведомлений:', error);
  // Обработка ошибки
}
```

## Тестирование

```typescript
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getNotifications } from '@/api/notifications';

test('должен загружать уведомления', async () => {
  const queryClient = new QueryClient();
  
  const { result } = renderHook(
    () => useQuery({
      queryKey: ['notifications'],
      queryFn: () => getNotifications(0, 10),
    }),
    { wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    )}
  );

  await waitFor(() => {
    expect(result.current.isSuccess).toBe(true);
  });
});
```

## Производительность

### Рекомендации:

1. **Используйте пагинацию** - не загружайте все уведомления сразу
2. **Кэшируйте результаты** - React Query делает это автоматически
3. **Фильтруйте на бэкенде** - используйте параметры фильтрации
4. **Обновляйте выборочно** - используйте инвалидацию конкретных запросов

### Мониторинг:

Следите за производительностью через:
- React DevTools Profiler
- Network tab в браузере
- Логи ошибок в консоли
