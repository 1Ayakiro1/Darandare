// Тестовый скрипт для проверки статей и preview_image
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://lublvnvoawndzhxuyxhxr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1Ymx2bnZvYXduZHloeHV5eGh4ciIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzMzNzc3NzQ2LCJleHAiOjIwNDkzNTM3NDZ9.7kF8rA2qW8KqXhZgD4JxJRQczPwLp2rYcVQhE2Xr8M4';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testArticles() {
  try {
    console.log('=== Проверка статей и preview_image ===');
    
    // Получаем последние 5 статей
    const { data: articles, error } = await supabase
      .from('articles')
      .select('id, title, preview_image, created_at')
      .not('published_at', 'is', null)
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (error) {
      console.error('Ошибка при получении статей:', error);
      return;
    }
    
    console.log(`Найдено статей: ${articles.length}`);
    
    articles.forEach((article, index) => {
      console.log(`\nСтатья ${index + 1}:`);
      console.log(`  ID: ${article.id}`);
      console.log(`  Заголовок: ${article.title}`);
      console.log(`  Preview_image: ${article.preview_image}`);
      console.log(`  Тип preview_image: ${typeof article.preview_image}`);
      console.log(`  Preview_image пуст: ${!article.preview_image}`);
    });
    
    // Считаем статистику
    const { count, error: countError } = await supabase
      .from('articles')
      .select('*', { count: 'exact', head: true })
      .not('published_at', 'is', null);
    
    const { count: countWithImage, error: countErrorWithImage } = await supabase
      .from('articles')
      .select('*', { count: 'exact', head: true })
      .not('published_at', 'is', null)
      .not('preview_image', 'is', null)
      .neq('preview_image', '');
    
    if (!countError && !countErrorWithImage) {
      console.log(`\n=== Статистика ===`);
      console.log(`Всего опубликованных статей: ${count}`);
      console.log(`Статей с preview_image: ${countWithImage}`);
      console.log(`Статей без preview_image: ${count - countWithImage}`);
    }
    
  } catch (err) {
    console.error('Общая ошибка:', err);
  }
}

testArticles();
