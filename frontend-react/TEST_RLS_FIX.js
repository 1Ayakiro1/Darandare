// ========================================
// ТЕСТ RLS ПОСЛЕ ИСПРАВЛЕНИЙ
// Скопируйте и вставьте в консоль
// ========================================

// Импортируем supabase если нужно
if (typeof supabase === 'undefined') {
  // Пробуем получить supabase из окна
  window.supabase = window.supabase || (await import('/src/lib/supabase.js')).supabase;
}

(async function testRLSFix() {
  console.log('🔧 Тестируем RLS после исправлений...\n');
  
  try {
    // 1. Проверяем auth.uid()
    console.log('🔐 1. Проверка auth.uid():');
    const { data: authId } = await supabase.rpc('get_current_user_id');
    console.log('   auth.uid():', authId || 'null');
    
    // 2. Тестируем доступ к таблицам
    console.log('\n📊 2. Тест доступа к таблицам:');
    const { data: rlsTest, error: rlsError } = await supabase.rpc('test_rls_access');
    
    if (rlsError) {
      console.log('   ❌ Ошибка RLS теста:', rlsError.message);
    } else {
      rlsTest.forEach(result => {
        if (result.error_message) {
          console.log(`   ❌ ${result.table_name}: ${result.error_message}`);
        } else {
          console.log(`   ✅ ${result.table_name}: чтение=${result.can_read}`);
        }
      });
    }
    
    // 3. Тестируем статьи
    console.log('\n📄 3. Тест доступа к статьям:');
    const { data: articles, error: articlesError } = await supabase
      .from('articles')
      .select('id, title, published_at')
      .limit(3);
      
    if (articlesError) {
      console.log('   ❌ Статьи:', articlesError.message);
    } else {
      console.log(`   ✅ Статьи: найдено ${articles.length} статей`);
      articles.forEach(article => {
        console.log(`      - ${article.title} (${article.published_at ? 'опубликована' : 'черновик'})`);
      });
    }
    
    // 4. Тестируем реакции
    console.log('\n❤️ 4. Тест реакций:');
    const { data: reactions, error: reactionsError } = await supabase
      .from('article_reactions')
      .select('*')
      .limit(3);
      
    if (reactionsError) {
      console.log('   ❌ Реакции:', reactionsError.message);
    } else {
      console.log(`   ✅ Реакции: найдено ${reactions.length} реакций`);
    }
    
    // 5. Тестируем комментарии
    console.log('\n💬 5. Тест комментариев:');
    const { data: comments, error: commentsError } = await supabase
      .from('comments')
      .select('id, content')
      .limit(3);
      
    if (commentsError) {
      console.log('   ❌ Комментарии:', commentsError.message);
    } else {
      console.log(`   ✅ Комментарии: найдено ${comments.length} комментариев`);
    }
    
    // 6. Тест добавления реакции (если на странице статьи)
    console.log('\n🧪 6. Тест добавления реакции:');
    const pathParts = window.location.pathname.split('/');
    const articleId = pathParts[pathParts.length - 1];
    
    if (articleId && articleId.length > 10) {
      try {
        const { error: testReactionError } = await supabase
          .from('article_reactions')
          .insert({
            article_id: articleId,
            user_id: authId,
            reaction: 'like'
          });
          
        if (testReactionError) {
          console.log('   ❌ Добавление реакции:', testReactionError.message);
        } else {
          console.log('   ✅ Реакция успешно добавлена!');
          
          // Удаляем тестовую реакцию
          await supabase
            .from('article_reactions')
            .delete()
            .eq('article_id', articleId)
            .eq('user_id', authId)
            .eq('reaction', 'like');
          console.log('   🧹 Тестовая реакция удалена');
        }
      } catch (e) {
        console.log('   ❌ Ошибка теста реакции:', e.message);
      }
    } else {
      console.log('   ⚠️ Не на странице статьи');
    }
    
    // 7. Итог
    console.log('\n🎯 ИТОГ RLS:');
    if (!articlesError && !reactionsError && !commentsError) {
      console.log('   ✅ RLS политики работают корректно!');
      console.log('   ✅ Реакции и комментарии должны работать!');
    } else {
      console.log('   ❌ Есть проблемы с RLS');
      console.log('   💥 Проверьте policies в базе данных');
    }
    
  } catch (error) {
    console.error('💥 Критическая ошибка:', error);
  }
})();
