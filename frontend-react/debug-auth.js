// Скрипт для диагностики проблем с аутентификацией
// Запустить в консоли браузера

async function debugAuth() {
  console.log('🔍 Starting auth debug...');
  
  try {
    // 1. Проверяем переменные окружения
    console.log('📋 Environment variables:');
    console.log('VITE_SUPABASE_URL:', import.meta.env?.VITE_SUPABASE_URL);
    console.log('VITE_SUPABASE_ANON_KEY exists:', !!import.meta.env?.VITE_SUPABASE_ANON_KEY);
    
    // 2. Проверяем сессию
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    console.log('📝 Session:', session);
    console.log('❌ Session error:', sessionError);
    
    if (session?.user) {
      console.log('✅ User authenticated:', session.user.id);
      console.log('👤 User email:', session.user.email);
      console.log('🔑 User metadata:', session.user.user_metadata);
      
      // 3. Проверяем профиль
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
        
      console.log('👥 Profile:', profile);
      console.log('❌ Profile error:', profileError);
      
      // 4. Проверяем auth.uid() на уровне базы
      const { data: authCheck } = await supabase
        .rpc('get_current_user_id');
        
      console.log('🆔 DB auth.uid():', authCheck);
      
      // 5. Тестируем простой запрос к таблице с RLS
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('id, title')
        .limit(1);
        
      console.log('📄 Articles test:', articles);
      console.log('❌ Articles error:', articlesError);
      
    } else {
      console.log('❌ No user session found');
    }
    
  } catch (error) {
    console.error('💥 Debug error:', error);
  }
}

// Запускаем диагностику
debugAuth();
