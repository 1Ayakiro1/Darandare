/**
 * Тест для проверки редактирования комментариев
 */

// Импортируем функции из API
import { updateComment, getArticleComments } from './src/api/comments.js';

async function testCommentEdit() {
  try {
    console.log('🔍 Проверка функции редактирования комментариев...');
    
    // Сначала получим список комментариев для статьи
    const articleId = 'test-article-id'; // Замените на реальный ID статьи
    console.log(`📝 Получение комментариев для статьи: ${articleId}`);
    
    const comments = await getArticleComments(articleId);
    console.log(`✅ Найдено комментариев: ${comments.comments.length}`);
    
    if (comments.comments.length === 0) {
      console.log('⚠️ Нет комментариев для тестирования');
      return;
    }
    
    // Берем первый комментарий для теста
    const testComment = comments.comments[0];
    console.log(`🎯 Тестируем комментарий ID: ${testComment.id}`);
    console.log(`📄 Текущий текст: "${testComment.text}"`);
    
    // Пробуем обновить комментарий
    const newText = `Обновленный текст комментария ${new Date().toISOString()}`;
    console.log(`✏️ Обновляем текст на: "${newText}"`);
    
    const updatedComment = await updateComment(testComment.id, { text: newText });
    console.log(`✅ Комментарий обновлен успешно!`);
    console.log(`📄 Новый текст: "${updatedComment.text}"`);
    
    // Проверяем, что текст действительно изменился
    if (updatedComment.text === newText) {
      console.log('✅ Текст комментария успешно изменен!');
    } else {
      console.log('❌ Текст комментария не изменился!');
      console.log(`Ожидали: "${newText}"`);
      console.log(`Получили: "${updatedComment.text}"`);
    }
    
  } catch (error) {
    console.error('❌ Ошибка при тестировании:', error);
    console.error('Детали:', error.message);
  }
}

// Запускаем тест
testCommentEdit();
