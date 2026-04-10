// Простой скрипт для проверки статей в базе
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://your-supabase-url.supabase.co';
const supabaseKey = 'your-anon-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testArticles() {
  console.log('=== Testing Articles ===');
  
  // 1. Проверяем все статьи
  console.log('\n1. All articles:');
  const { data: allArticles, error: allError } = await supabase
    .from('articles')
    .select('id, title, author_id, published_at, created_at')
    .limit(5);
    
  if (allError) {
    console.error('Error fetching all articles:', allError);
  } else {
    console.log('Found articles:', allArticles?.length || 0);
    console.log('Sample:', allArticles);
  }
  
  // 2. Проверяем опубликованные статьи
  console.log('\n2. Published articles:');
  const { data: publishedArticles, error: publishedError } = await supabase
    .from('articles')
    .select('id, title, author_id, published_at')
    .not('published_at', 'is', null)
    .limit(5);
    
  if (publishedError) {
    console.error('Error fetching published articles:', publishedError);
  } else {
    console.log('Published articles:', publishedArticles?.length || 0);
    console.log('Sample:', publishedArticles);
  }
  
  // 3. Проверяем профили
  console.log('\n3. Profiles:');
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, username, role')
    .limit(5);
    
  if (profilesError) {
    console.error('Error fetching profiles:', profilesError);
  } else {
    console.log('Profiles:', profiles?.length || 0);
    console.log('Sample:', profiles);
  }
  
  // 4. Проверяем статьи для конкретного пользователя (если есть)
  if (profiles && profiles.length > 0) {
    const testUserId = profiles[0].id;
    console.log(`\n4. Articles for user ${testUserId}:`);
    
    const { data: userArticles, error: userError } = await supabase
      .from('articles')
      .select('id, title, author_id, published_at')
      .eq('author_id', testUserId)
      .not('published_at', 'is', null);
      
    if (userError) {
      console.error('Error fetching user articles:', userError);
    } else {
      console.log('User articles:', userArticles?.length || 0);
      console.log('Sample:', userArticles);
    }
  }
}

testArticles().catch(console.error);
