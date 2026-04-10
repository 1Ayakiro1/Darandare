// Временный скрипт для очистки кэша профилей
// Выполнить в консоли браузера:
// import('/src/debug/clear-profile-cache.js').then(m => m.clearProfileCache())

export function clearProfileCache() {
  if (typeof window !== 'undefined' && window.queryClient) {
    // Очищаем все кэши профилей
    window.queryClient.invalidateQueries({ queryKey: ['profile'] })
    window.queryClient.invalidateQueries({ queryKey: ['profile-header'] })
    window.queryClient.invalidateQueries({ queryKey: ['user-articles-stats'] })
    window.queryClient.invalidateQueries({ queryKey: ['user-articles-formatted'] })
    window.queryClient.removeQueries({ queryKey: ['profile'] })
    window.queryClient.removeQueries({ queryKey: ['profile-header'] })
    window.queryClient.removeQueries({ queryKey: ['user-articles-stats'] })
    window.queryClient.removeQueries({ queryKey: ['user-articles-formatted'] })
    
    console.log('Profile cache cleared!')
    return true
  }
  console.log('QueryClient not found')
  return false
}

// Делаем доступным глобально
if (typeof window !== 'undefined') {
  window.clearProfileCache = clearProfileCache
}
