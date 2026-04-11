// Проверка проблем с CORS и доменами
console.log('🌍 CORS and Domain Check');

// 1. Текущий домен
console.log('Current origin:', window.location.origin);
console.log('Current hostname:', window.location.hostname);
console.log('Current protocol:', window.location.protocol);

// 2. Supabase URL
console.log('Supabase URL:', import.meta.env?.VITE_SUPABASE_URL);

// 3. Frontend URL из env
console.log('Frontend URL:', import.meta.env?.VITE_FRONTEND_URL);

// 4. Проверяем cookie проблемы
console.log('Document cookie:', document.cookie);

// 5. Проверяем localStorage
try {
  const supabaseAuth = localStorage.getItem('supabase.auth.token');
  console.log('Supabase auth in localStorage:', !!supabaseAuth);
  if (supabaseAuth) {
    const parsed = JSON.parse(supabaseAuth);
    console.log('Token expires at:', new Date(parsed.expires_at * 1000));
    console.log('Token is expired:', Date.now() > parsed.expires_at * 1000);
  }
} catch (e) {
  console.error('Error reading localStorage:', e);
}

// 6. Тестируем соединение с Supabase
fetch(import.meta.env?.VITE_SUPABASE_URL + '/rest/v1/', {
  headers: {
    'apikey': import.meta.env?.VITE_SUPABASE_ANON_KEY,
    'Content-Type': 'application/json'
  }
})
.then(response => {
  console.log('Supabase connection status:', response.status);
  console.log('CORS headers:', response.headers.get('access-control-allow-origin'));
})
.catch(error => {
  console.error('Supabase connection error:', error);
});
