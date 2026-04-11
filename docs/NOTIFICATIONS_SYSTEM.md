# Система уведомлений

## Обзор

Полностью переписанная бэкенд-система уведомлений с улучшенными RPC функциями, оптимизированными запросами и расширенными возможностями управления.

## Основные функции

### Получение уведомлений

#### `get_user_notifications(p_user_id, p_limit, p_offset, p_unread_only, p_types)`

Возвращает уведомления пользователя с пагинацией и фильтрацией.

**Параметры:**
- `p_user_id` (UUID) - ID пользователя
- `p_limit` (INTEGER, по умолчанию 20) - Количество уведомлений на странице
- `p_offset` (INTEGER, по умолчанию 0) - Смещение для пагинации
- `p_unread_only` (BOOLEAN, по умолчанию false) - Только непрочитанные
- `p_types` (TEXT[], по умолчанию NULL) - Фильтр по типам уведомлений

**Возвращает:**
```sql
TABLE (
    id UUID,
    type TEXT,
    actor_id UUID,
    actor_username TEXT,
    actor_avatar_url TEXT,
    article_id UUID,
    article_title TEXT,
    article_slug TEXT,
    comment_id UUID,
    comment_content TEXT,
    discussion_id UUID,
    discussion_title TEXT,
    metadata JSONB,
    is_read BOOLEAN,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    realm_id UUID,
    realm_name TEXT
)
```

**Пример использования:**
```sql
-- Получить последние 10 непрочитанных уведомлений
SELECT * FROM get_user_notifications(
    'user-uuid'::uuid, 
    10, 
    0, 
    true, 
    ARRAY['comment', 'article_like']
);
```

#### `get_unread_notifications_count(p_user_id)`

Возвращает количество непрочитанных уведомлений по типам.

**Параметры:**
- `p_user_id` (UUID) - ID пользователя

**Возвращает:**
```sql
TABLE (
    type TEXT,
    count BIGINT
)
```

### Управление уведомлениями

#### `mark_notifications_read(p_user_id, p_notification_ids)`

Отмечает уведомления как прочитанные.

**Параметры:**
- `p_user_id` (UUID) - ID пользователя
- `p_notification_ids` (UUID[], по умолчанию NULL) - Конкретные ID уведомлений или NULL для всех

**Возвращает:**
- `INTEGER` - Количество обновленных уведомлений

**Примеры:**
```sql
-- Отметить все уведомления как прочитанные
SELECT mark_notifications_read('user-uuid'::uuid);

-- Отметить конкретные уведомления
SELECT mark_notifications_read(
    'user-uuid'::uuid, 
    ARRAY['notif1-uuid', 'notif2-uuid']
);
```

#### `create_notification(p_user_id, p_type, p_actor_id, p_article_id, p_comment_id, p_discussion_id, p_metadata, p_realm_id)`

Создает новое уведомление с проверкой дубликатов и настроек пользователя.

**Параметры:**
- `p_user_id` (UUID) - Получатель уведомления
- `p_type` (TEXT) - Тип уведомления
- `p_actor_id` (UUID, опционально) - Действующее лицо
- `p_article_id` (UUID, опционально) - Связанная статья
- `p_comment_id` (UUID, опционально) - Связанный комментарий
- `p_discussion_id` (UUID, опционально) - Связанное обсуждение
- `p_metadata` (JSONB, опционально) - Дополнительные данные
- `p_realm_id` (UUID, опционально) - Связанный realm

**Возвращает:**
- `UUID` - ID созданного уведомления или NULL если не создано

### Расширенные функции

#### `get_notifications_filtered(p_user_id, p_limit, p_offset, p_filters)`

Расширенная фильтрация уведомлений.

**Параметры:**
- `p_user_id` (UUID) - ID пользователя
- `p_limit` (INTEGER, по умолчанию 20) - Лимит
- `p_offset` (INTEGER, по умолчанию 0) - Смещение
- `p_filters` (JSONB, по умолчанию '{}') - Фильтры:
  ```json
  {
    "types": ["comment", "like"],
    "date_from": "2024-01-01",
    "date_to": "2024-12-31",
    "unread_only": false
  }
  ```

#### `bulk_notification_operations(p_operation, p_notification_ids, p_user_id)`

Массовые операции с уведомлениями.

**Параметры:**
- `p_operation` (TEXT) - Операция: 'mark_read', 'mark_unread', 'delete'
- `p_notification_ids` (UUID[]) - ID уведомлений
- `p_user_id` (UUID, опционально) - ID пользователя (для админов)

**Возвращает:**
- `INTEGER` - Количество обработанных уведомлений

#### `cleanup_old_notifications(p_days_old, p_user_id)`

Удаление старых прочитанных уведомлений.

**Параметры:**
- `p_days_old` (INTEGER, по умолчанию 30) - Возраст в днях
- `p_user_id` (UUID, опционально) - Конкретный пользователь (только для админов)

**Возвращает:**
- `INTEGER` - Количество удаленных уведомлений

### Административные функции

#### `create_system_notification(p_title, p_message, p_target_user_ids, p_metadata, p_realm_id)`

Создание системных уведомлений (только для админов).

**Параметры:**
- `p_title` (TEXT) - Заголовок
- `p_message` (TEXT) - Сообщение
- `p_target_user_ids` (UUID[], опционально) - Конкретные пользователи или NULL для всех
- `p_metadata` (JSONB, опционально) - Дополнительные данные
- `p_realm_id` (UUID, опционально) - Конкретный realm

**Возвращает:**
- `INTEGER` - Количество созданных уведомлений

#### `get_notifications_stats(p_days_back, p_realm_id)`

Статистика уведомлений (только для админов).

**Параметры:**
- `p_days_back` (INTEGER, по умолчанию 30) - Период в днях
- `p_realm_id` (UUID, опционально) - Фильтр по realm

**Возвращает:**
```sql
TABLE (
    date DATE,
    total_notifications BIGINT,
    unread_notifications BIGINT,
    by_type JSONB,
    top_users JSONB
)
```

## Типы уведомлений

- `article_like` - Лайк статьи (с агрегацией по порогам)
- `comment` - Новый комментарий к статье
- `comment_reply` - Ответ на комментарий
- `comment_like` - Лайк комментария
- `follow` - Новая подписка
- `blog_new_post` - Новая статья в блоге
- `article_added_to_collection` - Статья добавлена в коллекцию
- `system_announcement` - Системное объявление
- `discussion_reply` - Ответ в обсуждении

## Автоматические триггеры

### Умные уведомления о лайках статей
Система агрегирует лайки и уведомляет при достижении порогов:
1, 5, 10, 25, 50, 100, 500, 1000 лайков

### Защита от дубликатов
Для типов `article_like`, `comment_like`, `follow` система проверяет наличие похожих непрочитанных уведомлений за последний час.

### Учет настроек пользователя
Все уведомления учитывают персональные настройки в таблице `notification_preferences`.

## Оптимизация

### Индексы
- `idx_notifications_user_created` - По пользователю и дате
- `idx_notifications_user_unread` - По пользователю и статусу прочтения
- `idx_notifications_type` - По типу уведомления
- `idx_notifications_actor` - По действующему лицу

### Безопасность
- Все функции требуют аутентификации
- Пользователи могут работать только со своими уведомлениями
- Административные функции доступны только админам

## Примеры использования

### Получение уведомлений для фронтенда
```sql
-- Базовый запрос для страницы уведомлений
SELECT * FROM get_user_notifications(
    auth.uid()::uuid,
    20,
    0,
    false,
    NULL
);

-- Только непрочитанные
SELECT * FROM get_user_notifications(
    auth.uid()::uuid,
    10,
    0,
    true,
    NULL
);

-- Счетчики непрочитанных по типам
SELECT * FROM get_unread_notifications_count(auth.uid()::uuid);
```

### Отметка как прочитанное
```sql
-- Все уведомления
SELECT mark_notifications_read(auth.uid()::uuid);

-- Конкретные уведомления
SELECT mark_notifications_read(
    auth.uid()::uuid,
    ARRAY['uuid1', 'uuid2', 'uuid3']
);
```

### Расширенная фильтрация
```sql
SELECT * FROM get_notifications_filtered(
    auth.uid()::uuid,
    20,
    0,
    '{
        "types": ["comment", "article_like"],
        "date_from": "2024-01-01",
        "unread_only": true
    }'::jsonb
);
```

## Миграция

Система применена через миграции:
1. `20260411000002_improved_notifications_system.sql` - Основные функции
2. `20260411000003_advanced_notifications_management.sql` - Расширенные функции

Старые функции удалены для предотвращения конфликтов.
