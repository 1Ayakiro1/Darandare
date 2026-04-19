// ========================================
// БЫСТРАЯ ПРОВЕРКА АУТЕНТИФИКАЦИИ
// Скопируйте весь этот код и вставьте в консоль браузера
// ========================================

(async function quickAuthTest() {
  console.log('🔍 Начинаю проверку аутентификации...\n');
  
  try {
    // 1. Проверяем окружение
    console.log('📋 1. Окружение:');
    console.log('   Origin:', window.location.origin);
    console.log('   Supabase URL:', import.meta.env?.VITE_SUPABASE_URL?.substring(0, 30) + '...');
    console.log('   Frontend URL:', import.meta.env?.VITE_FRONTEND_URL);
    
    // 2. Проверяем сессию
    console.log('\n📝 2. Сессия Supabase:');
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.log('   ❌ Ошибка сессии:', sessionError.message);
    } else if (session?.user) {
      console.log('   ✅ Пользователь авторизован');
      console.log('   📧 Email:', session.user.email);
      console.log('   🆔 User ID:', session.user.id);
      console.log('   🔑 Создан:', new Date(session.user.created_at).toLocaleDateString());
    } else {
      console.log('   ❌ Сессия не найдена - пользователь не авторизован');
      return;
    }
    
    // 3. Проверяем профиль
    console.log('\n👤 3. Профиль пользователя:');
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();
      
    if (profileError) {
      console.log('   ❌ Ошибка профиля:', profileError.message);
    } else if (profile) {
      console.log('   ✅ Профиль найден');
      console.log('   👑 Имя пользователя:', profile.username);
      console.log('   🎭 Роль:', profile.role);
    } else {
      console.log('   ❌ Профиль не найден');
    }
    
    // 4. Проверяем auth.uid() на уровне базы
    console.log('\n🔐 4. Проверка auth.uid() в базе:');
    try {
      const { data: authId } = await supabase.rpc('get_current_user_id');
      if (authId) {
        console.log('   ✅ auth.uid() работает:', authId);
      } else {
        console.log('   ❌ auth.uid() вернул null - ПРОБЛЕМА С RLS!');
      }
    } catch (e) {
      console.log('   ❌ Ошибка вызова get_current_user_id:', e.message);
    }
    
    // 5. Тестируем доступ к данным
    console.log('\n📄 5. Тест доступа к данным:');
    const { data: articles, error: articlesError } = await supabase
      .from('articles')
      .select('id, title')
      .limit(1);
      
    if (articlesError) {
      console.log('   ❌ Ошибка доступа к статьям:', articlesError.message);
    } else {
      console.log('   ✅ Доступ к статьям работает');
    }
    
    // 6. Тестируем реакции
    console.log('\n❤️ 6. Тест реакций:');
    if (session?.user) {
      // Находим ID статьи на текущей странице
      const pathParts = window.location.pathname.split('/');
      const articleId = pathParts[pathParts.length - 1];
      
      if (articleId && articleId.length > 10) {
        try {
          const { data: reactions } = await supabase
            .from('article_reactions')
            .select('*')
            .eq('article_id', articleId)
            .eq('user_id', session.user.id);
            
          console.log('   ✅ Реакции на статью:', reactions?.length || 0);
          
          // Тестируем добавление реакции
          console.log('   🧪 Тестируем добавление реакции...');
          const { error: reactionError } = await supabase
            .from('article_reactions')
            .insert({
              article_id: articleId,
              user_id: session.user.id,
              reaction: 'like'
            });
            
          if (reactionError) {
            console.log('   ❌ Ошибка добавления реакции:', reactionError.message);
          } else {
            console.log('   ✅ Реакция успешно добавлена!');
            
            // Удаляем тестовую реакцию
            await supabase
              .from('article_reactions')
              .delete()
              .eq('article_id', articleId)
              .eq('user_id', session.user.id)
              .eq('reaction', 'like');
            console.log('   🧹 Тестовая реакция удалена');
          }
        } catch (e) {
          console.log('   ❌ Ошибка теста реакций:', e.message);
        }
      } else {
        console.log('   ⚠️ Не на странице статьи');
      }
    }
    
    // 7. Итог
    console.log('\n🎯 ИТОГ:');
    if (session?.user && profile && authId) {
      console.log('   ✅ Аутентификация работает корректно!');
      console.log('   ✅ Реакции и комментарии должны работать');
    } else {
      console.log('   ❌ Есть проблемы с аутентификацией');
      console.log('   💡 См. инструкцию AUTH_DEBUG_INSTRUCTIONS.md');
    }
    
  } catch (error) {
    console.error('💥 Критическая ошибка:', error);
  }
})();
