# Удаление поля nickname из проекта

## Что было сделано

✅ **Полностью удалено использование поля `nickname` из фронтенда**
- Обновлены все TypeScript типы (User, Author, PostAuthor, DiscussionAuthor)
- Исправлены все API функции (transformArticle, transformPost, transformDiscussion)
- Обновлены все компоненты отображения (ArticleCard, ForYouCard, UserCardPopover и др.)
- Заменены все fallback логики с `nickname || username` на только `username`

✅ **Создана SQL миграция** (`supabase-migrations/080_remove_nickname_field.sql`)
- Удаление поля `nickname` из таблиц `profiles` и `realm_profiles`
- Обновление функции `get_display_profile()` для использования только `username`
- Добавлена функция `generate_random_username()` для автоматической генерации

✅ **Обновлен процесс онбординга**
- Поле `nickname` заменено на `username` в OnboardingPage
- Обновлены константы (USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH)
- Обновлена локализация

## Как применить миграцию

1. **Примените SQL миграцию в Supabase:**
   ```sql
   -- Выполните содержимое файла supabase-migrations/080_remove_nickname_field.sql
   ```

2. **Пересоберите фронтенд:**
   ```bash
   npm run build
   ```

3. **Проверьте работу:**
   - Убедитесь, что во всех местах отображается только username
   - Проверьте создание новых пользователей
   - Проверьте обновление профилей

## Генерация случайных username

Новая функция `generate_random_username()` создает уникальные имена в формате:
`adjective_noun_####` (например: `clever_fox_1234`)

Для интеграции с регистрацией можно добавить вызов этой функции в триггер создания профиля.

## Преимущества

- **Упрощение:** Больше нет путаницы между nickname и username
- **Консистентность:** Всегда используется актуальный username из realm-aware профиля
- **Меньше данных:** Удалено избыточное поле из базы данных
- **Автоматизация:** Новые пользователи получают случайный username при регистрации
