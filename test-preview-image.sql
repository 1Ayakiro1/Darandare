-- Проверяем есть ли статьи с preview_image
SELECT 
  id, 
  title, 
  preview_image,
  CASE 
    WHEN preview_image IS NOT NULL AND preview_image != '' THEN 'HAS_IMAGE'
    ELSE 'NO_IMAGE'
  END as image_status
FROM articles 
WHERE published_at IS NOT NULL 
ORDER BY created_at DESC 
LIMIT 10;

-- Считаем количество статей с изображениями
SELECT 
  COUNT(*) as total_articles,
  COUNT(CASE WHEN preview_image IS NOT NULL AND preview_image != '' THEN 1 END) as articles_with_image,
  COUNT(CASE WHEN preview_image IS NULL OR preview_image = '' THEN 1 END) as articles_without_image
FROM articles 
WHERE published_at IS NOT NULL;
