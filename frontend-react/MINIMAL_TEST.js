// МИНИМАЛЬНЫЙ ТЕСТ - скопируйте ПОСЛЕДНИЕ 3 СТРОКИ на странице приложения

// Сначала выполните это в консоли на странице приложения:
console.log('supabase доступен:', typeof window.supabase !== 'undefined');

// Если undefined, выполните:
window.supabaseClient = window.supabase || (typeof supabase !== 'undefined' ? supabase : null);

// Затем выполните основную проверку:
(async() => {
  const sb = window.supabaseClient || window.supabase;
  if (!sb) { console.log('❌ Supabase недоступен'); return; }
  
  const {data: {session}} = await sb.auth.getSession();
  console.log('Сессия:', !!session);
  if (session) console.log('User ID:', session.user.id);
  
  const {data: articles} = await sb.from('articles').select('id').limit(1);
  console.log('Статьи:', articles?.length || 0);
})();
