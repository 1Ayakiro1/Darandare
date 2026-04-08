# 🚀 Supabase Migration Guide: Remove Nickname Field

## 📋 Overview

Эта миграция полностью удаляет поле `nickname` из базы данных и переводит проект на использование только `username`.

## ⚠️ Важные предупреждения

1. **СДЕЛАЙТЕ БЭКАП БАЗЫ ДАННЫХ** перед применением миграции
2. **Примените в нерабочее время** - миграция затронет пользовательские профили
3. **Тестируйте на стейджинге** перед применением на проде

## 🔄 Пошаговая инструкция

### Шаг 1: Подготовка

```bash
# 1. Сделайте бэкап базы данных
# В Supabase Dashboard: Settings > Database > Backups > Create Backup

# 2. Скачайте текущую схему для сравнения
# В Supabase Dashboard: Settings > Database > Export Schema
```

### Шаг 2: Применение миграции

**Способ А: Через Supabase Dashboard**
1. Откройте Supabase Dashboard
2. Перейдите в Settings > Database
3. Нажмите "New Migration"
4. Вставьте содержимое файла `080_remove_nickname_field_complete.sql`
5. Нажмите "Apply"

**Способ Б: Через CLI (если настроен)**
```bash
supabase db push
```

### Шаг 3: Проверка после миграции

Выполните эти SQL запросы в Supabase SQL Editor для проверки:

```sql
-- 1. Проверяем что колонки nickname удалены
SELECT column_name 
FROM information_schema.columns 
WHERE table_name IN ('profiles', 'realm_profiles') 
  AND column_name = 'nickname';
-- Должно вернуть 0 строк

-- 2. Проверяем что у всех профилей есть username
SELECT COUNT(*) as empty_usernames 
FROM public.profiles 
WHERE username IS NULL OR username = '';
-- Должно вернуть 0

-- 3. Проверяем работу функции get_display_profile
SELECT * FROM public.get_display_profile(
  (SELECT id FROM public.profiles LIMIT 1), 
  NULL
) LIMIT 1;

-- 4. Тестируем генерацию случайных username
SELECT public.generate_random_username();
```

### Шаг 4: Обновление фронтенда

```bash
# 1. Установите зависимости
npm install

# 2. Соберите проект
npm run build

# 3. Проверьте что нет ошибок компиляции
```

### Шаг 5: Финальное тестирование

1. **Проверьте регистрацию новых пользователей**
   - Новый пользователь должен получить случайный username
   - Профиль должен создаваться без ошибок

2. **Проверьте отображение в ленте**
   - Все статьи должны показывать актуальный username
   - Не должно быть пустых имен авторов

3. **Проверьте обновление профилей**
   - Изменение username должно работать
   - Сохранение профиля не должно вызывать ошибок

## 🔄 Откат миграции (если что-то пошло не так)

Если возникнут проблемы, можно откатить миграцию:

```sql
-- Восстановление колонок nickname
ALTER TABLE public.profiles ADD COLUMN nickname text;
ALTER TABLE public.realm_profiles ADD COLUMN nickname text;

-- Восстановление данных из бэкапа
UPDATE public.profiles p
SET nickname = b.nickname
FROM profiles_nickname_backup b
WHERE p.id = b.id;

UPDATE public.realm_profiles rp
SET nickname = b.nickname  
FROM realm_profiles_nickname_backup b
WHERE rp.user_id = b.user_id AND rp.realm_id = b.realm_id;
```

## ✅ Что делает миграция

1. **Сохраняет бэкап** данных nickname в таблицы `*_nickname_backup`
2. **Копирует nickname в username** если username пустой
3. **Удаляет колонки nickname** из таблиц `profiles` и `realm_profiles`
4. **Обновляет функцию** `get_display_profile()` 
5. **Добавляет функцию** генерации случайных username
6. **Создает триггер** для автоматической генерации username
7. **Добавляет constraints** для обязательного username
8. **Создает индексы** для производительности

## 🎯 Результат

После миграции:
- ✅ Больше нет поля `nickname` в базе данных
- ✅ Все пользователи имеют `username`  
- ✅ Новые пользователи получают случайный `username`
- ✅ Лента всегда показывает актуальное имя автора
- ✅ Код стал проще и консистентнее

## 🆘 Поддержка

Если возникнут проблемы:
1. Проверьте логи в Supabase Dashboard
2. Запустите верификационные запросы выше
3. Используйте бэкап таблицы для восстановления данных
4. Свяжитесь с командой разработки

---

**⚠️ Важно:** Удалите бэкап таблицы только после полной проверки работы системы!
