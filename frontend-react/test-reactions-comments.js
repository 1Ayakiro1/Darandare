// Простой тест для проверки реакций и комментариев
// Запустить в консоли браузера на странице статьи

// Тест реакций статьи
async function testArticleReactions() {
  console.log('🧪 Testing article reactions...');
  
  try {
    // Получаем текущие данные статьи
    const articleId = window.location.pathname.split('/').pop();
    console.log('Article ID:', articleId);
    
    // Находим компонент ReactionBar
    const reactionBar = document.querySelector('[aria-label="Reactions"]');
    if (!reactionBar) {
      console.error('❌ ReactionBar not found');
      return;
    }
    
    console.log('✅ ReactionBar found');
    
    // Находим кнопки реакций
    const reactionButtons = reactionBar.querySelectorAll('button[aria-pressed]');
    console.log(`✅ Found ${reactionButtons.length} reaction buttons`);
    
    // Кликаем на первую реакцию (если есть)
    if (reactionButtons.length > 0) {
      console.log('🔄 Testing reaction click...');
      reactionButtons[0].click();
      
      // Ждем немного и проверяем результат
      setTimeout(() => {
        console.log('✅ Reaction clicked - check if UI updated');
      }, 1000);
    }
    
  } catch (error) {
    console.error('❌ Error testing reactions:', error);
  }
}

// Тест комментариев
async function testComments() {
  console.log('🧪 Testing comments...');
  
  try {
    // Находим секцию комментариев
    const commentsSection = document.querySelector('section[aria-label*="comments"], section[aria-label*="Comments"]');
    if (!commentsSection) {
      console.error('❌ Comments section not found');
      return;
    }
    
    console.log('✅ Comments section found');
    
    // Находим textarea для комментария
    const commentTextarea = commentsSection.querySelector('textarea');
    if (!commentTextarea) {
      console.error('❌ Comment textarea not found');
      return;
    }
    
    console.log('✅ Comment textarea found');
    
    // Находим кнопку отправки
    const submitButton = commentsSection.querySelector('button[type="button"]:not([variant])');
    if (!submitButton) {
      console.error('❌ Submit button not found');
      return;
    }
    
    console.log('✅ Submit button found');
    
    // Пробуем написать тестовый комментарий
    commentTextarea.value = 'Тестовый комментарий для проверки функциональности';
    console.log('📝 Test comment written');
    
    // Проверяем что кнопка стала активной
    if (!submitButton.disabled) {
      console.log('✅ Submit button is enabled');
    } else {
      console.log('❌ Submit button is still disabled');
    }
    
  } catch (error) {
    console.error('❌ Error testing comments:', error);
  }
}

// Запускаем тесты
console.log('🚀 Starting reactions and comments tests...');
setTimeout(() => {
  testArticleReactions();
  testComments();
}, 2000);
