-- Временное решение: Добавляем тестовое preview_image для первой статьи
UPDATE articles 
SET preview_image = 'articles/test-article-preview.jpg' 
WHERE id = (
  SELECT id FROM articles 
  WHERE published_at IS NOT NULL 
  ORDER BY created_at DESC 
  LIMIT 1
) AND preview_image IS NULL;

-- Проверяем результат
SELECT id, title, preview_image FROM articles 
WHERE published_at IS NOT NULL 
ORDER BY created_at DESC 
LIMIT 3;
