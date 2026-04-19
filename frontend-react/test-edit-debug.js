/**
 * Тест для отладки редактирования комментариев
 */

// Создадим простой тест, который проверяет обновление через Supabase
import { supabase } from './src/lib/supabase.js';

async function testCommentUpdate() {
  try {
    console.log('🔍 Тестирование обновления комментария...');
    
    // Получаем текущего пользователя
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      console.error('❌ Пользователь не авторизован:', userError);
      return;
    }
    console.log(`✅ Пользователь: ${user.email} (ID: ${user.id})`);
    
    // Получаем комментарии пользователя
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
      return;
    }
    
    const comment = comments[0];
    console.log(`🎯 Найден комментарий ID: ${comment.id}`);
    console.log(`📄 Текущий content: "${comment.content}"`);
    console.log(`📄 Текущий text: "${comment.text}"`);
    
    // Обновляем комментарий
    const newText = `ТЕСТОВОЕ ОБНОВЛЕНИЕ ${new Date().toISOString()}`;
    console.log(`✏️ Обновляем на: "${newText}"`);
    
    const { data: updatedComment, error: updateError } = await supabase
      .from('comments')
      .update({ content: newText, text: newText })
      .eq('id', comment.id)
      .select('*')
      .single();
      
    if (updateError) {
      console.error('❌ Ошибка обновления:', updateError);
      return;
    }
    
    console.log('✅ Комментарий обновлен в базе данных!');
    console.log(`📄 Новый content: "${updatedComment.content}"`);
    console.log(`📄 Новый text: "${updatedComment.text}"`);
    console.log(`📅 Обновлен: ${updatedComment.updated_at}`);
    
    // Проверяем, что данные действительно изменились
    if (updatedComment.content === newText && updatedComment.text === newText) {
      console.log('✅ ОБНОВЛЕНИЕ РАБОТАЕТ КОРРЕКТНО!');
    } else {
      console.log('❌ Данные не обновились как ожидалось');
    }
    
  } catch (error) {
    console.error('❌ Непредвиденная ошибка:', error);
  }
}

// Запускаем тест
testCommentUpdate();
