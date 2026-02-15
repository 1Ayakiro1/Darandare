/**
 * MOCK DATA FOR SIDEBAR — для теста. Удалить этот файл и убрать импорты при готовности.
 */
export const USE_SIDEBAR_MOCK = true;

export const MOCK_TRENDING_ARTICLES = [
  { id: 'mock-1', title: 'Введение в React 19 и Server Components', views: 1250, author: { nickname: 'Алексей', username: 'alex_dev' } },
  { id: 'mock-2', title: 'Типы и дженерики в TypeScript: практика', views: 980, author: { nickname: 'Мария', username: 'maria_ts' } },
  { id: 'mock-3', title: 'Tailwind v4: что нового и как мигрировать', views: 756, author: { nickname: 'Дмитрий', username: 'dmitry_css' } },
  { id: 'mock-4', title: 'Supabase: от нуля до production за день', views: 542, author: { nickname: 'Елена', username: 'elena_be' } },
  { id: 'mock-5', title: 'Оптимизация бандла: tree-shaking и code splitting', views: 421, author: { nickname: 'Игорь', username: 'igor_vite' } },
];

export const MOCK_TOP_AUTHORS = [
  { author: { uuid: 'mock-uuid-1', nickname: 'Платон', username: 'platon_dev' }, score: 65.71 },
  { author: { uuid: 'mock-uuid-2', nickname: 'Radio_4or_you', username: 'radio4' }, score: 48.2 },
  { author: { uuid: 'mock-uuid-3', nickname: 'Артём', username: 'artem_frontend' }, score: 32.5 },
  { author: { uuid: 'mock-uuid-4', nickname: 'София', username: 'sofia_react' }, score: 28.9 },
  { author: { uuid: 'mock-uuid-5', nickname: 'Никита', username: 'nikita_fullstack' }, score: 21.3 },
];

export const MOCK_COLLECTIONS = [
  { id: 'mock-col-1', title: 'React и экосистема', articlesCount: 12, ownerId: 'u1', description: null, coverImage: null, isPublic: true, inviteToken: null, likesCount: 0, savesCount: 0, createdAt: '', updatedAt: '' },
  { id: 'mock-col-2', title: 'Туториалы по TypeScript', articlesCount: 8, ownerId: 'u2', description: null, coverImage: null, isPublic: true, inviteToken: null, likesCount: 0, savesCount: 0, createdAt: '', updatedAt: '' },
  { id: 'mock-col-3', title: 'Базы данных и ORM', articlesCount: 5, ownerId: 'u3', description: null, coverImage: null, isPublic: true, inviteToken: null, likesCount: 0, savesCount: 0, createdAt: '', updatedAt: '' },
];
