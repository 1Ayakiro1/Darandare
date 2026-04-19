/**
 * Финальный тест для проверки функциональности редактирования комментариев
 */

import { supabase } from './src/lib/supabase.js';
import { updateComment, getArticleComments } from './src/api/comments.js';

async function testCommentEditFlow() {
  try {
    console.log('🔍 Тестирование полного цикла редактирования комментария...');
    
    // 1. Проверяем авторизацию
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      console.error('❌ Пользователь не авторизован:', userError);
      return;
    }
    console.log(`✅ Пользователь авторизован: ${user.email}`);
    
    // 2. Получаем комментарии пользователя
    const { data: comments, error: commentsError } = await supabase
      .from('comments')
      .select('*')
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(1);
      
    if (commentsError) {
      console.error('❌ Ошибка получения комментариев:', commentsError);
      return;
    }
    
    if (!comments || comments.length === 0) {
      console.log('⚠️ У пользователя нет комментариев для теста');
      console.log('💡 Создадим тестовый комментарий...');
      
      // Создаем тестовый комментарий
      const testArticleId = 'test-article-id'; // Замените на реальный ID
      const { data: newComment, error: createError } = await supabase
        .from('comments')
        .insert({
          content: 'Тестовый комментарий для редактирования',
          text: 'Тестовый комментарий для редактирования',
          article_id: testArticleId,
          author_id: user.id
        })
        .select('*')
        .single();
        
      if (createError) {
        console.error('❌ Ошибка создания тестового комментария:', createError);
        return;
      }
      
      console.log('✅ Тестовый комментарий создан:', newComment.id);
      comments[0] = newComment;
    }
    
    const comment = comments[0];
    console.log(`🎯 Работаем с комментарием ID: ${comment.id}`);
    console.log(`📄 Исходный текст: "${comment.content}"`);
    
    // 3. Тестируем обновление через API функцию
    const newText = `Обновлено через API: ${new Date().toISOString()}`;
    console.log(`✏️ Обновляем через API функцию...`);
    
    try {
      const updatedComment = await updateComment(comment.id, { text: newText });
      console.log('✅ API функция обновления работает!');
      console.log(`📄 Новый текст: "${updatedComment.text}"`);
      
      if (updatedComment.text === newText) {
        console.log('✅ Текст успешно обновлен через API!');
      } else {
        console.log('❌ Текст не совпадает с ожидаемым');
      }
    } catch (apiError) {
      console.error('❌ Ошибка API функции обновления:', apiError);
    }
    
    // 4. Проверяем состояние в базе данных
    const { data: dbComment, error: dbError } = await supabase
      .from('comments')
      .select('*')
      .eq('id', comment.id)
      .single();
      
    if (dbError) {
      console.error('❌ Ошибка проверки БД:', dbError);
      return;
    }
    
    console.log('🔍 Проверка состояния в базе данных:');
    console.log(`📄 content: "${dbComment.content}"`);
    console.log(`📄 text: "${dbComment.text}"`);
    console.log(`📅 updated_at: ${dbComment.updated_at}`);
    
    // 5. Тестируем получение комментариев через API
    if (comment.article_id) {
      console.log('🔍 Тестируем получение комментариев через getArticleComments...');
      try {
        const commentsData = await getArticleComments(comment.article_id);
        const fetchedComment = commentsData.comments.find(c => c.id === comment.id);
        
        if (fetchedComment) {
          console.log(`📄 Текст через getArticleComments: "${fetchedComment.text}"`);
          console.log('✅ getArticleComments работает корректно!');
        } else {
          console.log('❌ Комментарий не найден в getArticleComments');
        }
      } catch (fetchError) {
        console.error('❌ Ошибка getArticleComments:', fetchError);
      }
    }
    
    console.log('🎉 Тест завершен!');
    
  } catch (error) {
    console.error('❌ Непредвиденная ошибка:', error);
  }
}

// Запускаем тест
testCommentEditFlow();
