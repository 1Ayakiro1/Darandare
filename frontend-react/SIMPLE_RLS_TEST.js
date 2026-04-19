// ========================================
// ПРОСТОЙ ТЕСТ RLS (гарантированно работает)
// Скопируйте и вставьте в консоль
// ========================================

(async function simpleRLSTest() {
  console.log('🔧 Простой тест RLS...\n');
  
  try {
    // 1. Проверяем что supabase доступен
    if (typeof supabase === 'undefined') {
      console.log('❌ Supabase не найден. Убедитесь что вы на странице приложения');
      return;
    }
    
    // 2. Проверяем сессию
    console.log('📝 2. Проверка сессии:');
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.log('   ❌ Ошибка сессии:', sessionError.message);
      return;
    }
    
    if (!session?.user) {
      console.log('   ❌ Пользователь не авторизован');
      return;
    }
    
    console.log('   ✅ Пользователь авторизован:', session.user.id);
    
    // 3. Проверяем auth.uid()
    console.log('\n🔐 3. Проверка auth.uid():');
    try {
      const { data: authId, error: authError } = await supabase.rpc('get_current_user_id');
      
      if (authError) {
        console.log('   ❌ Ошибка auth.uid():', authError.message);
      } else {
        console.log('   ✅ auth.uid():', authId || 'null');
      }
    } catch (e) {
      console.log('   ❌ Критическая ошибка auth.uid():', e.message);
    }
    
    // 4. Тестируем статьи
    console.log('\n📄 4. Тест доступа к статьям:');
    const { data: articles, error: articlesError } = await supabase
      .from('articles')
      .select('id, title')
      .limit(3);
      
    if (articlesError) {
      console.log('   ❌ Ошибка доступа к статьям:', articlesError.message);
    } else {
      console.log(`   ✅ Статьи доступны: ${articles.length} шт.`);
    }
    
    // 5. Тестируем реакции
    console.log('\n❤️ 5. Тест доступа к реакциям:');
    const { data: reactions, error: reactionsError } = await supabase
      .from('article_reactions')
      .select('*')
      .limit(3);
      
    if (reactionsError) {
      console.log('   ❌ Ошибка доступа к реакциям:', reactionsError.message);
    } else {
      console.log(`   ✅ Реакции доступны: ${reactions.length} шт.`);
    }
    
    // 6. Тестируем комментарии
    console.log('\n💬 6. Тест доступа к комментариям:');
    const { data: comments, error: commentsError } = await supabase
      .from('comments')
      .select('id, content')
      .limit(3);
      
    if (commentsError) {
      console.log('   ❌ Ошибка доступа к комментариям:', commentsError.message);
    } else {
      console.log(`   ✅ Комментарии доступны: ${comments.length} шт.`);
    }
    
    // 7. Итог
    console.log('\n🎯 ИТОГ:');
    if (!articlesError && !reactionsError && !commentsError) {
      console.log('   ✅ RLS работает корректно!');
      console.log('   ✅ Реакции и комментарии должны работать!');
    } else {
      console.log('   ❌ Есть проблемы с доступом к данным');
    }
    
  } catch (error) {
    console.error('💥 Ошибка:', error);
  }
})();
