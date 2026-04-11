# Инструкция по диагностике проблем с аутентификацией и безопасностью

## Проблема
В консоли видны ошибки безопасности:
- `auth.uid()` возвращает `null` в базе данных
- Ошибки CORS и cookie
- React error #418

## Причины
1. **Несоответствие доменов** - приложение может работать на домене, не добавленном в Supabase redirect URLs
2. **Проблемы с JWT токеном** - токен не передается или истек
3. **RLS политики блокируют запросы** - `auth.uid()` = null блокирует доступ к данным

## Шаги для диагностики

### 1. Запустите скрипт диагностики
В консоли браузера выполните:
```javascript
// Загрузите и выполните debug-auth.js
```

### 2. Проверьте CORS настройки
```javascript
// Загрузите и выполните check-cors.js
```

### 3. Проверьте redirect URLs в Supabase
Зайдите в Supabase Dashboard → Project Settings → Authentication → URL Configuration:

**Должны быть добавлены:**
- `http://localhost:5173` (для разработки)
- `http://localhost:5173/auth/callback`
- `http://localhost:5173/auth/desktop-callback`
- Ваш домен для продакшена

### 4. Проверьте переменные окружения
В `.env` файле должны быть:
```
VITE_SUPABASE_URL=https://lublvnvoawndnmkgndct.supabase.co
VITE_SUPABASE_ANON_KEY=ваш_anon_key
VITE_FRONTEND_URL=http://localhost:5173
```

### 5. Проверьте RLS политики
Выполните в базе данных:
```sql
SELECT auth.uid(); -- Должен вернуть UUID пользователя
```

## Возможные решения

### Решение 1: Обновите redirect URLs
1. Зайдите в Supabase Dashboard
2. Settings → Authentication → URL Configuration  
3. Добавьте все необходимые URLs

### Решение 2: Проверьте домен разработки
Убедитесь, что приложение работает на `http://localhost:5173`, а не на `file://` или другом домене

### Решение 3: Очистите хранилище
```javascript
// В консоли браузера
localStorage.clear();
sessionStorage.clear();
document.cookie.split(";").forEach(function(c) { 
  document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
});
```

### Решение 4: Перезайдите в систему
После очистки хранилища перезайдите через страницу логина

## Тестирование
После исправлений:
1. Проверьте `auth.uid()` возвращает UUID
2. Проверьте реакции и комментарии работают
3. Убедитесь что ошибок CORS нет

## Если проблема осталась
Проверьте:
- Сетевые запросы во вкладке Network
- JWT токен в localStorage (`supabase.auth.token`)
- Заголовки запросов к Supabase API
